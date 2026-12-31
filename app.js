const API = "https://api.frankfurter.dev/v1";
const CURRENCIES = {
  AUD:"Australian Dollar", BRL:"Brazilian Real", CAD:"Canadian Dollar", CHF:"Swiss Franc",
  CNY:"Chinese Yuan", DKK:"Danish Krone", EUR:"Euro", GBP:"British Pound",
  HKD:"Hong Kong Dollar", IDR:"Indonesian Rupiah", INR:"Indian Rupee", JPY:"Japanese Yen",
  KRW:"South Korean Won", MXN:"Mexican Peso", MYR:"Malaysian Ringgit", NOK:"Norwegian Krone",
  NZD:"New Zealand Dollar", PHP:"Philippine Peso", PLN:"Polish Zloty", SEK:"Swedish Krona",
  SGD:"Singapore Dollar", THB:"Thai Baht", TRY:"Turkish Lira", USD:"US Dollar", ZAR:"South African Rand"
};
const $ = (id) => document.getElementById(id);
const state = { rate:null, rateDate:null, source:"Frankfurter API", manual:false, chart:null, days:30, watchlist:JSON.parse(localStorage.getItem("rw_watchlist")||"[]"), history:JSON.parse(localStorage.getItem("rw_history")||"[]"), lastFetched:null };
const fromSelect=$("fromCurrency"), toSelect=$("toCurrency");

function fillCurrencies(){
  Object.entries(CURRENCIES).sort((a,b)=>a[0].localeCompare(b[0])).forEach(([code,name])=>{
    [fromSelect,toSelect].forEach(select=>{const option=document.createElement("option");option.value=code;option.textContent=`${code} — ${name}`;select.appendChild(option);});
  });
  fromSelect.value="USD";toSelect.value="INR";
}
function numberFormat(value, code){
  try{return new Intl.NumberFormat("en-IN",{style:"currency",currency:code,maximumFractionDigits:code==="INR"?2:4}).format(value);}
  catch{return `${code} ${Number(value).toLocaleString("en-IN",{maximumFractionDigits:4})}`;}
}
function plainRate(value){return Number(value).toLocaleString("en-IN",{maximumFractionDigits:6});}
function pair(){return `${fromSelect.value}/${toSelect.value}`;}
function setStatus(text,offline=false){$("connectionStatus").textContent=text;$("connectionStatus").classList.toggle("offline",offline);}
function setMessage(text,error=false){$("message").textContent=text;$("message").classList.toggle("error",error);}
function cacheKey(base){return `rw_rates_${base}`;}
function readCache(base){try{return JSON.parse(localStorage.getItem(cacheKey(base))||"null");}catch{return null;}}
function writeCache(base,data){localStorage.setItem(cacheKey(base),JSON.stringify(data));}
function updateAge(){
  if(!state.rateDate){$("rateAge").textContent="Unavailable";return;}
  const ageDays=Math.floor((Date.now()-new Date(state.rateDate+"T23:59:59Z").getTime())/86400000);
  $("rateAge").textContent=ageDays<=1?"Recent reference rate":`${ageDays} day(s) old`;
}
async function loadRate(){
  const from=fromSelect.value,to=toSelect.value;
  if(from===to){state.rate=1;state.rateDate=new Date().toISOString().slice(0,10);state.source="Same currency";state.manual=false;render();return;}
  if(state.manual){render();return;}
  setStatus("Updating…");
  const cached=readCache(from);
  try{
    const response=await fetch(`${API}/latest?base=${encodeURIComponent(from)}&symbols=${encodeURIComponent(to)}`);
    if(!response.ok)throw new Error(`Rate service returned ${response.status}`);
    const data=await response.json();
    if(!data.rates||!data.rates[to])throw new Error("Rate not available for this pair");
    state.rate=data.rates[to];state.rateDate=data.date;state.source="Frankfurter API";state.lastFetched=Date.now();
    writeCache(from,{rate:state.rate,date:state.rateDate,to,base:from,savedAt:Date.now()});
    setStatus("Online");setMessage("Latest available reference rate loaded.");
  }catch(error){
    if(cached&&cached.to===to&&cached.rate){
      state.rate=cached.rate;state.rateDate=cached.date;state.source="Cached rate";setStatus("Offline · cached",true);
      setMessage("Network unavailable. Showing the saved rate and its original date.");
    }else{
      state.rate=null;state.rateDate=null;setStatus("Offline",true);
      setMessage("Could not load this pair. Enter a manual rate to continue.",true);
    }
  }
  render();
}
function render(){
  const amount=Math.max(0,Number($("amount").value)||0),from=fromSelect.value,to=toSelect.value;
  $("pairTitle").textContent=pair();
  $("snapshotDescription").textContent=`1 ${from} expressed in ${to}`;
  $("rateSource").textContent=state.source;
  $("rateDate").textContent=state.rateDate||"—";
  updateAge();
  if(state.rate==null){
    $("convertedAmount").textContent="Rate unavailable";$("rateText").textContent="—";$("snapshotRate").textContent="—";return;
  }
  const result=amount*state.rate;
  $("convertedAmount").textContent=numberFormat(result,to);
  $("rateText").textContent=`1 ${from} = ${plainRate(state.rate)} ${to}`;
  $("snapshotRate").textContent=plainRate(state.rate);
  $("rateTimestamp").textContent=state.manual?"Custom rate":`Rate date: ${state.rateDate||"unknown"}`;
}
async function loadTrend(){
  const from=fromSelect.value,to=toSelect.value,days=state.days;
  $("chartPeriod").textContent=`Last ${days} days`;
  if(from===to){drawChart([{date:"Today",rate:1}]);$("chartStats").textContent="Same currency · no movement";return;}
  const end=new Date(),start=new Date();start.setDate(end.getDate()-days);
  const fmt=d=>d.toISOString().slice(0,10);
  $("chartMessage").textContent="Loading historical rates…";
  try{
    const response=await fetch(`${API}/${fmt(start)}..${fmt(end)}?base=${encodeURIComponent(from)}&symbols=${encodeURIComponent(to)}`);
    if(!response.ok)throw new Error("Historical data unavailable");
    const data=await response.json();
    const points=Object.entries(data.rates||{}).map(([date,rates])=>({date,rate:rates[to]})).filter(p=>Number.isFinite(p.rate)).sort((a,b)=>a.date.localeCompare(b.date));
    if(!points.length)throw new Error("No historical rates returned");
    drawChart(points);const values=points.map(p=>p.rate),min=Math.min(...values),max=Math.max(...values),avg=values.reduce((a,b)=>a+b,0)/values.length;
    $("chartStats").textContent=`Min ${plainRate(min)} · Max ${plainRate(max)} · Avg ${plainRate(avg)} ${to}`;
    $("chartMessage").textContent=`${points.length} historical data points · ${from} to ${to}`;
  }catch(error){$("chartStats").textContent="Trend unavailable";$("chartMessage").textContent="Historical data could not be loaded. Check your internet connection and try again.";}
}
function drawChart(points){
  const canvas=$("rateChart");if(state.chart)state.chart.destroy();
  state.chart=new Chart(canvas,{type:"line",data:{labels:points.map(p=>p.date),datasets:[{data:points.map(p=>p.rate),borderColor:"#75e0c0",backgroundColor:"rgba(117,224,192,.10)",borderWidth:2,fill:true,tension:.28,pointRadius:points.length>60?0:2,pointHoverRadius:5}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>`${plainRate(c.parsed.y)} ${toSelect.value}`}}},scales:{x:{ticks:{color:"#8295ad",maxTicksLimit:7},grid:{display:false}},y:{ticks:{color:"#8295ad",callback:v=>Number(v).toLocaleString("en-IN",{maximumFractionDigits:3})},grid:{color:"rgba(145,162,186,.10)"}}}}});
}
function saveHistory(){
  if(state.rate==null)return;
  const amount=Number($("amount").value)||0;
  state.history.unshift({from:fromSelect.value,to:toSelect.value,amount,result:amount*state.rate,rate:state.rate,date:new Date().toISOString()});
  state.history=state.history.slice(0,12);localStorage.setItem("rw_history",JSON.stringify(state.history));renderHistory();
}
function renderHistory(){
  $("historyList").innerHTML="";
  if(!state.history.length){$("historyList").innerHTML='<p class="empty-state">Your conversions will appear here.</p>';return;}
  state.history.forEach(item=>{
    const el=document.createElement("div");el.className="history-item";
    const left=document.createElement("div"),right=document.createElement("div");left.innerHTML=`<div class="history-main">${item.from} → ${item.to}</div><div class="history-sub">${numberFormat(item.amount,item.from)} · ${new Date(item.date).toLocaleString()}</div>`;
    right.innerHTML=`<div class="history-value">${numberFormat(item.result,item.to)}</div><div class="history-sub">Rate ${plainRate(item.rate)}</div>`;el.append(left,right);$("historyList").appendChild(el);
  });
}
function renderWatchlist(){
  $("watchlist").innerHTML="";$("watchCount").textContent=`${state.watchlist.length} pair${state.watchlist.length===1?"":"s"}`;
  if(!state.watchlist.length){$("watchlist").innerHTML='<p class="empty-state">No saved pairs yet. Add the current pair above.</p>';return;}
  state.watchlist.forEach(p=>{
    const el=document.createElement("div");el.className="watch-item";
    const left=document.createElement("div");left.innerHTML=`<div class="watch-pair">${p.from} / ${p.to}</div><div class="watch-value">Tap ↗ to load this pair</div>`;
    const actions=document.createElement("div");actions.className="watch-actions";
    const open=document.createElement("button");open.type="button";open.textContent="↗";open.title="Open pair";open.addEventListener("click",()=>{fromSelect.value=p.from;toSelect.value=p.to;state.manual=false;loadRate();loadTrend();});
    const remove=document.createElement("button");remove.type="button";remove.textContent="×";remove.title="Remove pair";remove.addEventListener("click",()=>{state.watchlist=state.watchlist.filter(x=>x.from!==p.from||x.to!==p.to);localStorage.setItem("rw_watchlist",JSON.stringify(state.watchlist));renderWatchlist();});
    actions.append(open,remove);el.append(left,actions);$("watchlist").appendChild(el);
  });
}
function refreshPair(){state.manual=false;$("manualRate").value="";loadRate();loadTrend();}
fromSelect.addEventListener("change",refreshPair);toSelect.addEventListener("change",refreshPair);
$("amount").addEventListener("input",render);
$("swapButton").addEventListener("click",()=>{const old=fromSelect.value;fromSelect.value=toSelect.value;toSelect.value=old;refreshPair();});
document.querySelectorAll("[data-amount]").forEach(button=>button.addEventListener("click",()=>{$("amount").value=button.dataset.amount;render();}));
document.querySelectorAll(".range-button").forEach(button=>button.addEventListener("click",()=>{document.querySelectorAll(".range-button").forEach(b=>b.classList.remove("active"));button.classList.add("active");state.days=Number(button.dataset.days);loadTrend();}));
$("applyManual").addEventListener("click",()=>{const rate=Number($("manualRate").value);if(!Number.isFinite(rate)||rate<=0){setMessage("Enter a valid rate greater than zero.",true);return;}state.rate=rate;state.rateDate=new Date().toISOString().slice(0,10);state.source="Manual override";state.manual=true;setStatus("Custom rate",true);setMessage("Custom rate applied. It is labelled as a manual rate.");render();});
$("clearManual").addEventListener("click",()=>{state.manual=false;$("manualRate").value="";refreshPair();});
$("addWatchlist").addEventListener("click",()=>{const p={from:fromSelect.value,to:toSelect.value};if(p.from===p.to){setMessage("Choose two different currencies to save a pair.",true);return;}if(!state.watchlist.some(x=>x.from===p.from&&x.to===p.to)){state.watchlist.push(p);localStorage.setItem("rw_watchlist",JSON.stringify(state.watchlist));renderWatchlist();setMessage("Pair added to your watchlist.");}else setMessage("This pair is already in your watchlist.");});
$("clearHistory").addEventListener("click",()=>{state.history=[];localStorage.setItem("rw_history","[]");renderHistory();});
fillCurrencies();renderWatchlist();renderHistory();loadRate();loadTrend();
