/* Pure recommendation engine, ported from the supplied VB.NET source. */
(function(root){
"use strict";
const features=[
 {name:"Price",unit:"USD",mean:16850,sd:8450},
 {name:"Acceleration",unit:"sec",mean:10.45,sd:2.15},
 {name:"Braking",unit:"ft",mean:142.3,sd:11.2},
 {name:"Handling",unit:"g",mean:0.785,sd:0.065},
 {name:"Mileage",unit:"mpg",mean:25.8,sd:5.4}
];
const defaults=[-.5,.5,0,.2,1];
function number(s){
 const t=String(s).trim();
 if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(t)) throw Error("Expected a finite number: "+(t||"(blank)"));
 const n=Number(t);
 if(!Number.isFinite(n)||Math.abs(n)>1e12) throw Error("Number outside supported range: "+t);
 return n;
}
function records(text,sep){
 text=text.replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n");
 let rows=[],row=[],field="",quoted=false,closed=false,line=1,start=1;
 function pushField(){row.push(field);field="";closed=false;}
 function pushRow(){pushField();if(row.some(x=>x.trim()!=="")) rows.push({line:start,fields:row});row=[];start=line+1;}
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else{field+=c;if(c==="\n")line++;}continue;}
  if(c===sep){pushField();continue;}
  if(c==="\n"){pushRow();line++;continue;}
  if(closed){if(c===" ")continue;throw Error("Unexpected text after closing quote at line "+line);}
  if(c==='"'){if(field.trim()!=="")throw Error("Unexpected quote at line "+line);field="";quoted=true;}
  else field+=c;
 }
 if(quoted)throw Error("Unclosed quoted field starting at line "+start);
 if(field!==""||row.length||closed)pushRow();
 return rows;
}
const aliases=[
 ["name","car","model","carmodel","carname","vehicle","vehiclename","automobile","automobilename","makeandmodel"],
 ["price","priceusd","pricez","zprice","pricezscore","pricein","priceindollars"],
 ["acceleration","accel","accelerationsec","accelsec","accelerationseconds","accelz","zaccel","zacceleration","accelerationz","accelerationzscore","accelzscore"],
 ["braking","brake","brakingft","brakingfeet","brakingdistance","brakingdistanceft","brakingz","zbraking","brakingzscore"],
 ["handling","handlingg","handlingz","zhandling","handlingzscore"],
 ["mileage","mileagempg","mpg","fuel economy".replace(/ /g,""),"mileagez","zmileage","mileagezscore"]
];
function headerMap(fields){
 const keys=fields.map(x=>x.toLowerCase().replace(/[^a-z0-9]/g,""));
 const map=aliases.map(a=>keys.reduce((r,k,i)=>a.includes(k)?r.concat(i):r,[]));
 if(map.every(x=>x.length===1)&&new Set(map.flat()).size===6)return map.flat();
 return null;
}
function parse(text,delimiter="auto",mapping="header"){
 let candidates=delimiter==="auto"?[",","\t",";"]:[delimiter], possible=[],errors=[];
 for(const sep of candidates){try{
   const rows=records(text,sep);
   if(rows.length<2)throw Error("File needs a header and at least one data row.");
   let h=mapping==="position"?(rows[0].fields.length>=6?[0,1,2,3,4,5]:null):headerMap(rows[0].fields);
   if(h)possible.push({rows,h,sep});
 }catch(e){errors.push(e.message);}}
 if(possible.length!==1)throw Error(possible.length>1?"Ambiguous delimiter; choose it explicitly.": "Cannot identify six columns. Use Name, Price, Acceleration, Braking, Handling, Mileage (or select first-six-column mode). "+errors.slice(0,1).join(""));
 let {rows,h,sep}=possible[0], cars=[],bad=[];
 for(const r of rows.slice(1)){
  try{
   if(r.fields.length!==rows[0].fields.length)throw Error("column count differs from header");
   const name=r.fields[h[0]].trim();
   if(!name)throw Error("missing car name");
   cars.push({name,values:h.slice(1).map(i=>number(r.fields[i])),index:cars.length});
  }catch(e){bad.push("Line "+r.line+": "+e.message);}
 }
 if(bad.length)throw Error("Invalid dataset ("+bad.length+" row"+(bad.length===1?"":"s")+"). "+bad.slice(0,5).join("; ")+(bad.length>5?"; …":""));
 if(!cars.length)throw Error("No usable cars.");
 return {cars,delimiter:sep};
}
function scale(values,mode){
 if(values.length!==5||!values.every(Number.isFinite))throw Error("Five finite measurements are required.");
 if(mode==="raw"){
   if(values.some(v=>v<0))throw Error("Raw measurements cannot be negative. Check your scale selection.");
   return values.map((v,i)=>(v-features[i].mean)/features[i].sd);
 }
 if(mode!=="z")throw Error("Choose the measurement scale.");
 return values.slice();
}
function cluster(z){
 if(z[3]<-3||z[2]<-3)return "Cluster 3 · Atypical Outlier";
 if(z[0]>.4||z[4]<-.8)return "Cluster 2 · Luxury / Sports";
 return "Cluster 1 · Economy Sedans";
}
function analyze(cars,mode){
 const rows=cars.map(c=>({...c,z:scale(c.values,mode)}));
 const extremes=rows.filter(r=>r.z.some(v=>Math.abs(v)>6)).length;
 const warnings=[];
 if(extremes)warnings.push(extremes+" car(s) have |z| > 6. Verify the selected dataset scale, measurement units and baseline. Extreme values are allowed.");
 if(mode==="raw"&&cars.every(c=>c.values.every(v=>Math.abs(v)<=6)))warnings.push("All raw values are small; they may already be Z-scores.");
 if(mode==="z"&&cars.some(c=>c.values.some(v=>Math.abs(v)>50)))warnings.push("Very large Z-scores detected. Your file may contain raw measurements.");
 return {rows,warnings};
}
function recommend(rows,z){
 return rows.map(c=>{
  const distance=Math.hypot(...c.z.map((v,i)=>v-z[i]));
  return {...c,cluster:cluster(c.z),distance,fit:Math.max(0,100-20*distance)};
 }).sort((a,b)=>a.distance-b.distance||a.index-b.index).slice(0,3);
}
const api={features,defaults,number,records,parse,scale,cluster,analyze,recommend};
if(typeof module==="object"&&module.exports)module.exports=api;else root.CarEngine=api;
})(globalThis);
