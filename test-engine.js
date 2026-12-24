"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),E=require("./engine.js");
let n=0;
function test(name,fn){fn();n++;console.log("PASS",name);}
const text=fs.readFileSync(__dirname+"/sample-cars.csv","utf8");
const parsed=E.parse(text),rows=E.analyze(parsed.cars,"z").rows,ranked=E.recommend(rows,E.defaults);
test("sample: seven valid rows and quoted model name",()=>{assert.equal(rows.length,7);assert.equal(rows[3].name,"Juniper, Sport");});
test("top-three sorted by distance, exact closest match",()=>{assert.deepEqual(ranked.map(x=>x.name),["Cedar Eco","Birch Compact","Maple Sedan"]);assert.equal(ranked[0].distance,0);assert.equal(ranked[0].fit,100);assert.ok(Math.abs(ranked[1].distance-Math.sqrt(.08))<1e-12);});
test("raw and standardized inputs yield equivalent distance",()=>{const raw=z=>z.map((v,i)=>E.features[i].mean+v*E.features[i].sd);const rawCars=parsed.cars.map(c=>({...c,values:raw(c.values)}));const r=E.recommend(E.analyze(rawCars,"raw").rows,E.scale(raw(E.defaults),"raw"));assert.deepEqual(r.map(x=>x.name),ranked.map(x=>x.name));r.forEach((x,i)=>assert.ok(Math.abs(x.distance-ranked[i].distance)<1e-10));});
test("all original cluster thresholds and precedence",()=>{assert.match(E.cluster([1,0,-3.1,0,0]),/Cluster 3/);assert.match(E.cluster([.4,0,-3,-3,-.8]),/Cluster 1/);assert.match(E.cluster([.41,0,0,0,0]),/Cluster 2/);assert.match(E.cluster([0,0,0,0,-.81]),/Cluster 2/);});
test("tab and semicolon separated files",()=>{for(const s of ["\t",";"]){const input=["Name","Price","Acceleration","Braking","Handling","Mileage"].join(s)+"\n"+["Car",0,0,0,0,0].join(s);assert.equal(E.parse(input).delimiter,s);}});
test("reordered headers, BOM, CRLF, quoted newline and escaped quotes",()=>{const r=E.parse('\uFEFFMileage,Handling,Name,Braking,Acceleration,Price\r\n1,.2,"Two ""words""\nline",0,.5,-.5\r\n');assert.equal(r.cars[0].name,'Two "words"\nline');assert.deepEqual(r.cars[0].values,E.defaults);});
test("malformed rows, missing columns, nonnumeric, unclosed quotes rejected",()=>{const head="Name,Price,Acceleration,Braking,Handling,Mileage\n";for(const row of ["X,1,2,3,4","X,1,2,3,4,5,6","X,,2,3,4,5","X,NaN,2,3,4,5","X,Infinity,2,3,4,5",'"X,1,2,3,4,5'])assert.throws(()=>E.parse(head+row));assert.throws(()=>E.parse("A,B\n1,2"));});
test("legacy first-six-column option",()=>{assert.equal(E.parse("a,b,c,d,e,f,ignored\nCar,0,0,0,0,0,ok","auto","position").cars.length,1);});
test("scaling warnings and invalid negative raw values",()=>{assert.throws(()=>E.scale([-1,0,0,0,0],"raw"));assert.ok(E.analyze([{name:"x",values:[16850,10,142,.8,26]}],"z").warnings.length);});
test("fit capped at zero, fewer than three records, deterministic ties",()=>{const x=[{name:"A",z:[10,0,0,0,0],index:0},{name:"B",z:[-10,0,0,0,0],index:1}];const r=E.recommend(x,[0,0,0,0,0]);assert.equal(r.length,2);assert.equal(r[0].name,"A");assert.equal(r[0].fit,0);});
console.log(n+" engine tests passed.");
