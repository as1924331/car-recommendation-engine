"use strict";
const E=CarEngine,$=id=>document.getElementById(id);
const sample=`Name,Price,Acceleration,Braking,Handling,Mileage
Cedar Eco,-0.5,0.5,0.0,0.2,1.0
Birch Compact,-0.4,0.4,0.1,0.1,0.8
Maple Sedan,-0.7,0.9,0.2,0.0,0.7
"Juniper, Sport",1.2,-1.2,-0.5,1.2,-1.4
Willow Touring,0.2,0.0,0.1,0.6,0.2
Aspen GT,1.5,-1.4,-0.8,1.5,-1.2
Elm Vintage,-0.3,1.2,-3.2,-3.5,-0.5`;
let source=null,sourceName="",rows=[],requestId=0,previousMode="z";
const fields=E.features.map((f,i)=>{
 const wrap=document.createElement("div"),label=document.createElement("label"),input=document.createElement("input");
 label.htmlFor="pref"+i;input.id=label.htmlFor;input.type="text";input.inputMode="decimal";input.required=true;input.autocomplete="off";input.value=E.defaults[i];
 wrap.append(label,input);$("fields").append(wrap);
 const tr=document.createElement("tr");
 for(const val of [f.name+" ("+f.unit+")",f.mean,f.sd]){const td=document.createElement("td");td.textContent=val;tr.append(td);}
 $("baseline").append(tr);
 return {input,label,f};
});
function clearResults(message){
 $("results").replaceChildren();$("zsummary").hidden=true;$("best").textContent="—";$("closest").textContent="—";$("resultStatus").textContent=message;
}
function status(message,error=false){$("dataStatus").textContent=message;$("dataStatus").classList.toggle("error",error);}
function prefError(message=""){$("prefError").hidden=!message;$("prefError").textContent=message;}
function refresh(){
 rows=[];$("count").textContent="0";$("run").disabled=true;$("dataWarnings").replaceChildren();prefError();clearResults("Load a valid dataset and choose its scale.");
 if(source===null){status("No dataset loaded. Upload a file or try sample data.");return;}
 try{
 const delim=$("delimiter").value==="tab"?"\t":$("delimiter").value;
 const data=E.parse(source,delim,$("mapping").value);
 if(!$("datasetScale").value){status(sourceName+": "+data.cars.length+" valid rows. Choose the dataset measurement scale.");return;}
 const report=E.analyze(data.cars,$("datasetScale").value);
 rows=report.rows;
 $("count").textContent=rows.length.toLocaleString();
 status(sourceName+" · "+rows.length.toLocaleString()+" valid cars · "+({"\t":"tab",",":"comma",";":"semicolon"}[data.delimiter])+" separated");
 for(const warning of report.warnings){const p=document.createElement("p");p.textContent=warning;$("dataWarnings").append(p);}
 $("run").disabled=false;clearResults("Ready. Enter your preferences and find your top matches.");
 }catch(e){status(e.message,true);}
}
async function upload(file){
 if(!file)return;
 const id=++requestId;source=null;refresh();
 $("datasetScale").value="";
 try{
 if(!/\.(csv|txt)$/i.test(file.name))throw Error("Choose a .csv or .txt file.");
 if(file.size>10*1024*1024)throw Error("File exceeds the 10 MB limit.");
 status("Reading "+file.name+"…");
 const text=await file.text();if(id!==requestId)return;
 source=text;sourceName=file.name;refresh();
 }catch(e){if(id===requestId)status(e.message,true);}
}
$("file").addEventListener("change",e=>{upload(e.target.files[0]);e.target.value="";});
const drop=$("drop");
drop.addEventListener("dragover",e=>{e.preventDefault();drop.classList.add("drag");});
drop.addEventListener("dragleave",()=>drop.classList.remove("drag"));
drop.addEventListener("drop",e=>{e.preventDefault();drop.classList.remove("drag");upload(e.dataTransfer.files[0]);});
$("demo").addEventListener("click",()=>{++requestId;source=sample;sourceName="Sample dataset (fictional cars)";$("datasetScale").value="z";$("delimiter").value="auto";$("mapping").value="header";refresh();});
$("download").addEventListener("click",()=>{
 const url=URL.createObjectURL(new Blob([sample+"\n"],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="sample-cars.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
for(const id of ["datasetScale","delimiter","mapping"])$(id).addEventListener("change",refresh);
function updateLabels(){
 const mode=$("prefScale").value;
 for(const {label,f} of fields)label.textContent=f.name+" ("+(mode==="z"?"Z":f.unit)+")";
 $("prefHelp").textContent=mode==="z"?"Z = 0 is the benchmark average. Values outside ±3 are allowed.":"Use original units: USD, seconds, feet, g and mpg.";
}
function reset(){
 const mode=$("prefScale").value;
 fields.forEach(({input,f},i)=>input.value=mode==="z"?E.defaults[i]:Number((f.mean+E.defaults[i]*f.sd).toFixed(8)));
 updateLabels();prefError();clearResults(rows.length?"Preferences changed. Run the recommendation again.":"Load a valid dataset first.");
}
$("prefScale").addEventListener("change",()=>{
 const next=$("prefScale").value;
 try{
 const vals=fields.map(x=>E.number(x.input.value));
 const z=E.scale(vals,previousMode);
 const updated=next==="z"?z:z.map((v,i)=>v*E.features[i].sd+E.features[i].mean);
 if(next==="raw"&&updated.some(v=>v<0))throw Error("These Z-scores correspond to negative raw measurements.");
 fields.forEach(({input},i)=>input.value=Number(updated[i].toFixed(8)));
 prefError();
 }catch(e){fields.forEach(({input})=>input.value="");prefError("Enter new preferences in the selected scale. "+e.message);}
 previousMode=next;updateLabels();clearResults(rows.length?"Preferences changed. Run the recommendation again.":"Load a valid dataset first.");
});
$("reset").addEventListener("click",reset);
fields.forEach(({input})=>input.addEventListener("input",()=>{prefError();clearResults(rows.length?"Preferences changed. Run the recommendation again.":"Load a valid dataset first.");}));
function el(tag,cls,value){const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e;}
$("preferences").addEventListener("submit",event=>{
 event.preventDefault();prefError();
 try{
 if(!rows.length)throw Error("Load a valid dataset first.");
 const z=E.scale(fields.map(x=>E.number(x.input.value)),$("prefScale").value);
 const matches=E.recommend(rows,z);clearResults("Showing "+matches.length+" of "+rows.length+" cars, ranked by closest distance."+(z.some(v=>Math.abs(v)>6)?" Some preference Z-scores exceed ±6; verify scale.":""));
 $("best").textContent=matches[0].fit.toFixed(1)+"%";$("closest").textContent=matches[0].distance.toFixed(3);
 matches.forEach((m,i)=>{
 const card=el("article","match"+(i===0?" first":"")),top=el("div","match-top"),title=el("div","match-title"),fit=el("div","fit"),track=el("div","track"),bar=el("div");
 title.append(el("strong","",m.name),el("span","",m.cluster));fit.append(el("strong","",m.fit.toFixed(1)+"%"),el("span","","fit score"));
 top.append(el("div","rank","#"+(i+1)),title,fit);bar.style.width=m.fit+"%";track.append(bar);track.setAttribute("aria-hidden","true");
 card.append(top,track,el("div","distance","Euclidean distance: "+m.distance.toFixed(3)));$("results").append(card);
 });
 $("zvalues").replaceChildren();z.forEach((v,i)=>{const cell=el("div");cell.append(el("small","",E.features[i].name),el("strong","",v.toFixed(3)));$("zvalues").append(cell);});$("zsummary").hidden=false;
 }catch(e){clearResults("No recommendations. Correct the preference values.");prefError(e.message);}
});
updateLabels();
