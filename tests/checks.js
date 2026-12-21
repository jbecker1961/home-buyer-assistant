const res=[]; const ok=(name,cond)=>res.push((cond?'PASS ':'FAIL ')+name);
try{
// Math
ok('P&I 400k 6.5% 30yr = 2528.27', monthlyPI(400000,6.5,30).toFixed(2)==='2528.27');
ok('no PMI at 20% down', pmiRate(80,700)===0);
ok('PMI 10% down, 760 score ~0.28%', pmiRate(90,770)===0.28);
ok('PMI 5% down, 680 score ~0.96%', pmiRate(95,690)===0.96);
ok('PMI lower on 15yr', pmiRate(95,770,15)<pmiRate(95,770,30));
ok('FHA MIP 0.55% / 0.50% / high balance 0.75%', fhaMipRate(400000,96.5)===0.55&&fhaMipRate(400000,94)===0.5&&fhaMipRate(800000,96.5)===0.75);
ok('PMI ends ~9 yrs from 90% LTV', Math.abs(pmiEndMonth(360000,6.5,30,400000)-109)<3);
ok('condo proceeds net of costs', condoProceeds({condo:{own:true,plan:'sell',value:300000,balance:200000,sellPct:6}})===82000);
store={mode:'local',put:(c,o)=>puts.push(c+':'+o.id),remove:(c,id)=>puts.push('rm '+c+':'+id)};
onData(_local,{fromServer:true});
ok('seeded 2 people 2 houses 3 plans', D.people.length===2&&D.houses.length===2&&D.plans.length===3&&puts.length===8);
const click=(ds)=>listeners.click({target:{closest:()=>({dataset:ds})}});
const html=()=>appEl.innerHTML;
// results
ok('results renders', html().includes('Comfortable up to') && html().includes('Every plan × every house'));
ok('results has badges', /badge (green|yellow|red)/.test(html()));
click({act:'open-house',v:'seed-house-2'}); ok('detail opens', html().includes('Cash needed at closing')&&html().includes('If the rate changes'));
click({act:'plan',v:'seed-plan-2'}); click({act:'open-house',v:'seed-house-2'}); ok('sister plan detail w/ PMI', html().includes('PMI (est.'));
click({act:'planned',v:'no'}); ok('today toggle', ui.planned===false && !html().includes('Counting:'));
click({act:'planned',v:'yes'}); ok('planned toggle', html().includes('Counting: Daycare'));
click({act:'cell',plan:'seed-plan-1',house:'seed-house-1'}); ok('grid cell', ui.plan==='seed-plan-1'&&ui.openHouse==='seed-house-1');
// houses
click({act:'tab',v:'houses'}); ok('houses tab', html().includes('Sample: 4-bed colonial'));
click({act:'toggle',v:'seed-house-1'}); ok('house form', html().includes('data-bind="houses|seed-house-1|price"'));
// typing into price
listeners.input({target:{closest:()=>({tagName:'INPUT',dataset:{bind:'houses|seed-house-1|price',type:'num'},value:'$700,000'})}});
ok('typed price parsed', D.houses[0].price===700000);
click({act:'add-house'}); ok('add house', D.houses.length===3 && html().includes('Untitled house'));
const nid=D.houses[2].id; click({act:'del',coll:'houses',id:nid}); ok('delete arms', D.houses.length===3&&html().includes('Tap again'));
click({act:'del',coll:'houses',id:nid}); ok('delete confirms', D.houses.length===2);
// plans
click({act:'tab',v:'plans'}); click({act:'toggle',v:'seed-plan-2'}); click({act:'toggle',v:'settings'});
ok('plan form', html().includes('PMI quote')&&html().includes('Jumbo starts above'));
click({act:'set',bind:'plans|seed-plan-2|loan',v:'"fha30"'}); ok('switch to FHA', D.plans[1].loan==='fha30' && !html().includes('PMI quote'));
click({act:'set',bind:'plans|seed-plan-2|downMode',v:'"amt"'}); ok('down amt field', html().includes('plans|seed-plan-2|downAmt'));
click({act:'buyer',plan:'seed-plan-2',v:'seed-parents'}); ok('add buyer', D.plans[1].buyers.length===2);
click({act:'dup-plan',v:'seed-plan-2'}); ok('duplicate plan', D.plans.length===4 && D.plans[3].name.includes('(copy)'));
listeners.input({target:{closest:()=>({tagName:'INPUT',dataset:{bind:'settings|settings|taxRate',type:'num'},value:'2.1'})}}); ok('settings edit', settings().taxRate===2.1);
// people
click({act:'tab',v:'people'}); click({act:'toggle',v:'seed-sister'}); ok('person form', html().includes('Planned changes')&&html().includes('Brings in about'));
click({act:'add-item',id:'seed-sister',list:'planned'}); ok('add planned item', D.people[0].planned.length===2);
click({act:'lender',id:'seed-sister',i:'1'}); ok('lender toggle', D.people[0].planned[1].lender===true);
click({act:'rm-item',id:'seed-sister',list:'planned',i:'1'}); ok('remove item', D.people[0].planned.length===1);
click({act:'set',bind:'people|seed-sister|condo.plan',v:'"keep"'}); ok('keep condo shows rent', html().includes('Rent it out for'));
click({act:'del',coll:'people',id:'seed-parents'}); click({act:'del',coll:'people',id:'seed-parents'});
ok('remove person clears plans', !D.plans.some(p=>(p.buyers||[]).includes('seed-parents')));
click({act:'tab',v:'results'}); ok('results after edits', html().includes('Comfortable up to'));
click({act:'tab',v:'learn'}); ok('learn', html().includes('PMI and FHA mortgage insurance'));
// empty state
D={people:[],houses:[],plans:[],settings:null}; click({act:'tab',v:'results'}); ok('empty results', html().includes('Make a plan'));
}catch(e){res.push('ERROR '+e+' '+(e.line||'')+' '+e.stack)}
res.forEach(r=>console.log(r));
console.log(res.some(r=>!r.startsWith('PASS'))?'SOME CHECKS FAILED':'ALL '+res.length+' CHECKS PASSED');
