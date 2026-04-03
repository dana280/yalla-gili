import { useState, useEffect, useCallback, useRef } from "react";

const STORAGE_KEY = "yalla-gili-data";

// ─── API ────────────────────────────────────────────────────────
async function callAI(system, message) {
  try {
    const res = await fetch("/.netlify/functions/ai", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({system,message}) });
    if (res.ok) { const d = await res.json(); return d.text; }
  } catch(e){}
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", { method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1500,system:system||undefined,messages:[{role:"user",content:message}]}) });
    const d = await res.json(); return d.content?.map(i=>i.text||"").join("")||"";
  } catch(e){ return null; }
}

// ─── helpers ────────────────────────────────────────────────────
const getBMI=(kg,cm)=>kg&&cm?kg/((cm/100)**2):0;
const getBMILabel=b=>b<18.5?{text:"תת משקל",color:"#f0ad4e"}:b<25?{text:"משקל תקין",color:"#5cb85c"}:b<30?{text:"עודף משקל",color:"#f0ad4e"}:{text:"השמנה",color:"#d9534f"};
const getCalTarget=(w,h,a,g)=>{const b=g==="male"?10*w+6.25*h-5*a+5:10*w+6.25*h-5*a-161;return Math.round(b*1.2-300);};
const todayKey=()=>new Date().toISOString().slice(0,10);

const encouragements=["גילי, אתה מלך! כל צעד קטן הוא ניצחון 💪","יום חדש, הזדמנות חדשה 🌟","גם אם אתמול לא היה מושלם - היום מתחיל עכשיו ✨","הגוף שלך מודה לך 🙏","תזכור: התקדמות, לא שלמות 🎯","כל כוס מים זה ניצחון 💧","אתה עושה יותר מאתמול 🏆","תהיה עדין עם עצמך ❤️"];

const couchWorkouts=[
  {name:"אימון כיסא — חיטוב",emoji:"🪑",duration:300,steps:[
    {name:"חימום כתפיים",duration:30,desc:"סובב כתפיים קדימה ואחורה",icon:"🔄"},
    {name:"לחיצות ידיים",duration:40,desc:"חבר כפות מול החזה, לחץ 5 שניות, שחרר",icon:"🤲"},
    {name:"הרמת ברכיים",duration:45,desc:"הרם ברך, החזק 3 שניות. החלף.",icon:"🦵"},
    {name:"סיבובי גוף",duration:40,desc:"ידיים על כתפיים, סובב ימינה ושמאלה",icon:"🔁"},
    {name:"כיווץ בטן",duration:45,desc:"שב ישר, כווץ בטן 5 שניות, שחרר",icon:"💪"},
    {name:"עקבות למעלה",duration:40,desc:"הרם עקבים, החזק 3 שניות",icon:"🦶"},
    {name:"מתיחת צוואר",duration:30,desc:"הטה ראש ימינה 10 שניות, שמאלה 10",icon:"🧘"},
    {name:"נשימה עמוקה",duration:30,desc:"נשום 4, עצור 4, נשוף 6",icon:"🌬️"},
  ]},
  {name:"אימון ספה — גמישות",emoji:"🛋️",duration:300,steps:[
    {name:"סיבובי ראש",duration:30,desc:"עיגולים איטיים, 5 לכל כיוון",icon:"🔄"},
    {name:"מתיחת זרועות",duration:40,desc:"ידיים למעלה, נמתח 10 שניות",icon:"🙆"},
    {name:"פתיחת חזה",duration:35,desc:"ידיים מאחורי הראש, פתח מרפקים",icon:"🦅"},
    {name:"הארכת רגליים",duration:45,desc:"ישר רגל קדימה, החזק 5 שניות. החלף.",icon:"🦿"},
    {name:"סיבובי קרסול",duration:30,desc:"סובב קרסול 10 פעמים כל צד",icon:"🔃"},
    {name:"כיווץ ושחרור",duration:40,desc:"כווץ כל הגוף 5 שניות, שחרר. x5",icon:"⚡"},
    {name:"סיבוב פלג גוף",duration:40,desc:"סובב גוף עליון ימינה, החזק. שמאלה.",icon:"🌀"},
    {name:"נשימה מרגיעה",duration:40,desc:"עצום עיניים. 4-7-8.",icon:"😌"},
  ]},
  {name:"אימון שולחן — אנרגיה",emoji:"💼",duration:300,steps:[
    {name:"הנהוני ראש",duration:25,desc:"כן 10 פעמים, לא 10 פעמים",icon:"😊"},
    {name:"כתפיים לאוזניים",duration:35,desc:"הרם כתפיים, החזק 3 שניות, שחרר. x8",icon:"🤷"},
    {name:"לחיצות שולחן",duration:45,desc:"ידיים על שולחן, לחץ למטה 5 שניות. x8",icon:"🏋️"},
    {name:"צעדים בישיבה",duration:45,desc:"צעד ברגליים במקום, בישיבה",icon:"🏃"},
    {name:"אגרופים",duration:40,desc:"אגרוף ימני, שמאלי. לסירוגין. מהר!",icon:"🥊"},
    {name:"הרמת רגליים",duration:40,desc:"שתי רגליים ישרות, החזק 5 שניות. x6",icon:"🦵"},
    {name:"דחיפת תקרה",duration:35,desc:"ידיים למעלה, כאילו דוחף תקרה. x6",icon:"🙌"},
    {name:"מתיחת סיום",duration:35,desc:"נמתח הכי גבוה, נושם עמוק",icon:"✨"},
  ]},
];

const lazyExercises=[
  {name:"הליכה בחוץ",duration:"20 דק'",cal:100,emoji:"🚶",tip:"שים פודקאסט ותצא"},
  {name:"מתיחות על הספה",duration:"10 דק'",cal:30,emoji:"🧘",tip:"מתיחות קלות"},
  {name:"ריקוד בסלון",duration:"10 דק'",cal:80,emoji:"💃",tip:"שיר אחד ותזוז!"},
  {name:"סקוואטים",duration:"5 דק'",cal:40,emoji:"🪑",tip:"קום ושב 10x3"},
  {name:"מדרגות",duration:"5 דק'",cal:50,emoji:"🪜",tip:"3 קומות"},
  {name:"נשימות",duration:"5 דק'",cal:10,emoji:"🌬️",tip:"4-4-4"},
];

// ─── theme ──────────────────────────────────────────────────────
const T={bg:"#FFF8F0",card:"#FFFFFF",primary:"#FF8C42",primaryLight:"#FFD4B2",secondary:"#4ECDC4",secondaryLight:"#B8F0EB",text:"#2D3436",textLight:"#636E72",danger:"#FF6B6B",success:"#6BCB77",shadow:"0 2px 16px rgba(0,0,0,0.06)",radius:"18px"};
const baseBtn={border:"none",borderRadius:"14px",padding:"14px 28px",fontSize:"17px",fontWeight:700,cursor:"pointer",transition:"all 0.2s ease",fontFamily:"inherit"};
const labelStyle={display:"block",fontSize:14,color:T.textLight,marginBottom:6,textAlign:"right"};
const inputStyle={width:"100%",padding:"14px 16px",borderRadius:12,border:"2px solid #eee",fontSize:18,fontFamily:"inherit",outline:"none",boxSizing:"border-box",textAlign:"right"};

function Card({children,style,onClick}){return<div onClick={onClick} style={{background:T.card,borderRadius:T.radius,boxShadow:T.shadow,padding:20,marginBottom:14,transition:"transform 0.15s",cursor:onClick?"pointer":"default",...style}} onMouseEnter={e=>onClick&&(e.currentTarget.style.transform="scale(1.02)")} onMouseLeave={e=>onClick&&(e.currentTarget.style.transform="scale(1)")}>{children}</div>}
function ProgressRing({percent,size=90,stroke=8,color}){const r=(size-stroke)/2,c=2*Math.PI*r,p=Math.min(Math.max(percent,0),100);return<svg width={size} height={size} style={{transform:"rotate(-90deg)"}}><circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#f0f0f0" strokeWidth={stroke}/><circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color||T.primary} strokeWidth={stroke} strokeDasharray={c} strokeDashoffset={c-(p/100)*c} strokeLinecap="round" style={{transition:"stroke-dashoffset 0.6s ease"}}/></svg>}

// ─── VOICE ──────────────────────────────────────────────────────
function VoiceRecorder({onResult,isProcessing,placeholder,buttonLabel}){
  const[listening,setListening]=useState(false),[transcript,setTranscript]=useState(""),[supported,setSupported]=useState(true);
  const recRef=useRef(null);
  useEffect(()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){setSupported(false);return;}const r=new SR();r.lang="he-IL";r.continuous=false;r.interimResults=true;r.onresult=e=>{let f="",im="";for(let i=0;i<e.results.length;i++)e.results[i].isFinal?f+=e.results[i][0].transcript:im+=e.results[i][0].transcript;setTranscript(f||im);};r.onend=()=>setListening(false);r.onerror=()=>setListening(false);recRef.current=r;},[]);
  const toggle=()=>{if(!recRef.current)return;if(listening){recRef.current.stop();setListening(false);}else{setTranscript("");recRef.current.start();setListening(true);}};
  if(!supported)return<Card style={{textAlign:"center",padding:16,background:"#FFF3E0"}}><div style={{fontSize:14,color:T.textLight}}>🎤 הדפדפן לא תומך. נסה Chrome.</div></Card>;
  return<Card style={{background:listening?"linear-gradient(135deg,#FF6B6B22,#FF8C4222)":"linear-gradient(135deg,#4ECDC422,#667eea22)",border:listening?"2px solid #FF6B6B44":"2px solid transparent",textAlign:"center",padding:24}}>
    <div style={{fontSize:14,fontWeight:600,marginBottom:8}}>🎤 {placeholder||"ספר מה אכלת"}</div>
    <button onClick={toggle} disabled={isProcessing} style={{width:70,height:70,borderRadius:"50%",border:"none",background:listening?"linear-gradient(135deg,#FF6B6B,#ee5a24)":"linear-gradient(135deg,#4ECDC4,#44bd9e)",color:"#fff",fontSize:32,cursor:"pointer",boxShadow:listening?"0 0 0 10px rgba(255,107,107,0.2)":"0 4px 16px rgba(78,205,196,0.3)",animation:listening?"pulse 1.5s infinite":"none",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto"}}>{listening?"⏹":"🎙️"}</button>
    <div style={{fontSize:12,color:listening?T.danger:T.secondary,marginTop:8,fontWeight:600}}>{isProcessing?"⏳ מעבד...":listening?"מקשיב...":"לחץ להקלטה"}</div>
    {transcript&&<div style={{marginTop:14}}>
      <div style={{background:"#fff",borderRadius:12,padding:"12px 16px",fontSize:15,lineHeight:1.6,textAlign:"right",border:"1px solid #eee"}}>{transcript}</div>
      {!listening&&<div style={{display:"flex",gap:8,marginTop:10,justifyContent:"center"}}>
        <button onClick={()=>transcript.trim()&&onResult(transcript.trim())} disabled={isProcessing} style={{...baseBtn,background:T.primary,color:"#fff",padding:"10px 28px",fontSize:14,opacity:isProcessing?0.5:1}}>{isProcessing?"⏳":buttonLabel||"✅ הוסף"}</button>
        <button onClick={()=>{setTranscript("");toggle();}} disabled={isProcessing} style={{...baseBtn,background:"#eee",color:T.text,padding:"10px 16px",fontSize:14}}>🔄</button>
      </div>}
    </div>}
    <style>{`@keyframes pulse{0%{box-shadow:0 0 0 0 rgba(255,107,107,0.4)}70%{box-shadow:0 0 0 18px rgba(255,107,107,0)}100%{box-shadow:0 0 0 0 rgba(255,107,107,0)}}`}</style>
  </Card>;
}

// ─── COUCH WORKOUT TIMER ────────────────────────────────────────
function WorkoutPlayer({workout,onComplete}){
  const[si,setSi]=useState(0),[tl,setTl]=useState(workout.steps[0].duration),[run,setRun]=useState(false),[done,setDone]=useState(false);
  const ref=useRef(null);const step=workout.steps[si];
  const elapsed=workout.steps.slice(0,si).reduce((s,st)=>s+st.duration,0)+(step.duration-tl);
  useEffect(()=>{
    if(run&&tl>0){ref.current=setTimeout(()=>setTl(t=>t-1),1000);}
    else if(run&&tl===0){if(si<workout.steps.length-1){setSi(i=>i+1);setTl(workout.steps[si+1].duration);}else{setRun(false);setDone(true);onComplete?.(workout);}}
    return()=>clearTimeout(ref.current);
  },[run,tl,si]);
  if(done)return<Card style={{background:"linear-gradient(135deg,#6BCB77,#4ECDC4)",textAlign:"center",padding:30,color:"#fff"}}><div style={{fontSize:48,marginBottom:10}}>🎉</div><div style={{fontSize:22,fontWeight:700}}>סיימת!</div><div style={{fontSize:15,marginTop:8,opacity:0.9}}>5 דקות טיפול בגוף. כל הכבוד!</div></Card>;
  return<Card style={{background:"linear-gradient(145deg,#1a1a2e,#16213e)",color:"#fff",padding:24}}>
    <div style={{height:6,background:"rgba(255,255,255,0.1)",borderRadius:3,marginBottom:20,overflow:"hidden"}}><div style={{height:"100%",width:`${(elapsed/workout.duration)*100}%`,background:"linear-gradient(90deg,#FF8C42,#4ECDC4)",borderRadius:3,transition:"width 0.5s"}}/></div>
    <div style={{display:"flex",justifyContent:"space-between",marginBottom:16,fontSize:12,opacity:0.6}}><span>תרגיל {si+1}/{workout.steps.length}</span><span>{workout.name}</span></div>
    <div style={{textAlign:"center"}}>
      <div style={{fontSize:48,marginBottom:8}}>{step.icon}</div>
      <div style={{fontSize:20,fontWeight:700,marginBottom:6}}>{step.name}</div>
      <div style={{fontSize:14,opacity:0.8,lineHeight:1.6,marginBottom:20}}>{step.desc}</div>
      <div style={{position:"relative",display:"inline-block",marginBottom:16}}><ProgressRing percent={(tl/step.duration)*100} size={100} stroke={6} color="#4ECDC4"/><div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",fontSize:28,fontWeight:700}}>{tl}</div></div>
      <div style={{display:"flex",gap:10,justifyContent:"center"}}>
        <button onClick={()=>setRun(!run)} style={{...baseBtn,background:run?T.danger:T.success,color:"#fff",padding:"12px 36px",fontSize:16}}>{run?"⏸ עצור":"▶️ התחל"}</button>
        {si<workout.steps.length-1&&<button onClick={()=>{setSi(i=>i+1);setTl(workout.steps[si+1].duration);}} style={{...baseBtn,background:"rgba(255,255,255,0.15)",color:"#fff",padding:"12px 20px",fontSize:14}}>דלג →</button>}
      </div>
    </div>
    {si<workout.steps.length-1&&<div style={{marginTop:20,padding:"12px 16px",background:"rgba(255,255,255,0.06)",borderRadius:12}}><div style={{fontSize:11,opacity:0.5}}>הבא:</div><div style={{fontSize:14}}>{workout.steps[si+1].icon} {workout.steps[si+1].name}</div></div>}
  </Card>;
}

// ─── ONBOARDING ─────────────────────────────────────────────────
function Onboarding({onComplete}){
  const[step,setStep]=useState(0),[data,setData]=useState({name:"גילי",age:"",weight:"",height:"",gender:"male",target:""});
  const steps=[
    {title:"👋 שלום!",sub:"בוא נכיר",field:<div><label style={labelStyle}>שם</label><input style={inputStyle} value={data.name} onChange={e=>setData({...data,name:e.target.value})} placeholder="גילי"/></div>,valid:data.name.length>0},
    {title:"🎂 פרטים",sub:"נחשב מה מתאים",field:<div style={{display:"flex",flexDirection:"column",gap:14}}><div><label style={labelStyle}>גיל</label><input style={inputStyle} type="number" value={data.age} onChange={e=>setData({...data,age:e.target.value})} placeholder="30"/></div><div><label style={labelStyle}>מין</label><div style={{display:"flex",gap:10}}>{[["male","👨 זכר"],["female","👩 נקבה"]].map(([v,l])=><button key={v} onClick={()=>setData({...data,gender:v})} style={{...baseBtn,flex:1,background:data.gender===v?T.primary:"#f5f5f5",color:data.gender===v?"#fff":T.text,fontSize:16}}>{l}</button>)}</div></div></div>,valid:data.age>0},
    {title:"⚖️ מידות",sub:"איפה אתה",field:<div style={{display:"flex",flexDirection:"column",gap:14}}><div><label style={labelStyle}>משקל (ק״ג)</label><input style={inputStyle} type="number" value={data.weight} onChange={e=>setData({...data,weight:e.target.value})} placeholder="85"/></div><div><label style={labelStyle}>גובה (ס״מ)</label><input style={inputStyle} type="number" value={data.height} onChange={e=>setData({...data,height:e.target.value})} placeholder="175"/></div></div>,valid:data.weight>0&&data.height>0},
    {title:"🎯 מטרה?",sub:"צעד אחד בכל פעם",field:<div style={{display:"flex",flexDirection:"column",gap:10}}>{[["lose5","להוריד 5 ק״ג"],["lose10","להוריד 10 ק״ג"],["lose15","להוריד 15+ ק״ג"],["healthy","לאכול בריא"]].map(([v,l])=><button key={v} onClick={()=>setData({...data,target:v})} style={{...baseBtn,background:data.target===v?T.secondary:"#f5f5f5",color:data.target===v?"#fff":T.text,fontSize:16,textAlign:"right"}}>{l}</button>)}</div>,valid:data.target.length>0},
  ];
  const c=steps[step];
  return<div style={{minHeight:"100vh",background:T.bg,direction:"rtl",display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
    <div style={{maxWidth:420,width:"100%",textAlign:"center"}}>
      <div style={{marginBottom:20}}><span style={{fontSize:32,fontWeight:800,background:"linear-gradient(90deg,#FF8C42,#4ECDC4)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>YallaGili!</span> 🚀</div>
      <div style={{display:"flex",gap:8,justifyContent:"center",marginBottom:30}}>{steps.map((_,i)=><div key={i} style={{width:i===step?28:10,height:10,borderRadius:5,background:i<=step?T.primary:"#e0e0e0",transition:"all 0.3s"}}/>)}</div>
      <Card style={{padding:30,textAlign:"right"}}><h2 style={{fontSize:28,margin:"0 0 6px"}}>{c.title}</h2><p style={{color:T.textLight,margin:"0 0 24px",fontSize:15}}>{c.sub}</p>{c.field}</Card>
      <div style={{display:"flex",gap:10,marginTop:16}}>{step>0&&<button onClick={()=>setStep(step-1)} style={{...baseBtn,background:"#e0e0e0",color:T.text,flex:1}}>חזרה</button>}<button onClick={()=>step<steps.length-1?setStep(step+1):onComplete(data)} disabled={!c.valid} style={{...baseBtn,background:c.valid?T.primary:"#ccc",color:"#fff",flex:2,opacity:c.valid?1:0.5}}>{step<steps.length-1?"המשך ←":"🚀 יאללה!"}</button></div>
    </div>
  </div>;
}

// ─── DASHBOARD ──────────────────────────────────────────────────
function Dashboard({profile}){
  const[tab,setTab]=useState("home");
  const[todayLog,setTodayLog]=useState({meals:[],water:0,exercise:[],calories:0});
  const[logs,setLogs]=useState({});
  const[weightLog,setWeightLog]=useState([]);
  const[showMealPicker,setShowMealPicker]=useState(null);
  const[aiMessage,setAiMessage]=useState("");
  const[aiLoading,setAiLoading]=useState(false);
  const[showWeightInput,setShowWeightInput]=useState(false);
  const[newWeight,setNewWeight]=useState("");
  const[voiceProcessing,setVoiceProcessing]=useState(false);
  const[lastVoiceResult,setLastVoiceResult]=useState(null);
  const[fridgeProcessing,setFridgeProcessing]=useState(false);
  const[fridgeResult,setFridgeResult]=useState(null);
  const[fridgeText,setFridgeText]=useState("");
  const[activeWorkout,setActiveWorkout]=useState(null);
  // Shopping & Recipes
  const[shopProcessing,setShopProcessing]=useState(false);
  const[shopResult,setShopResult]=useState(null);
  const[recipeProcessing,setRecipeProcessing]=useState(false);
  const[recipeResult,setRecipeResult]=useState(null);
  const[inputText,setInputText]=useState("");

  const age=Number(profile.age),weight=weightLog.length>0?weightLog[weightLog.length-1].kg:Number(profile.weight);
  const height=Number(profile.height),bmi=getBMI(weight,height),bmiInfo=getBMILabel(bmi);
  const calTarget=getCalTarget(weight,height,age,profile.gender);
  const waterCups=Math.round(weight*0.033/0.25);

  useEffect(()=>{try{const s=localStorage.getItem(STORAGE_KEY);if(s){const p=JSON.parse(s);if(p.logs)setLogs(p.logs);if(p.weightLog)setWeightLog(p.weightLog);const ts=p.logs?.[todayKey()];if(ts)setTodayLog(ts);}}catch(e){}},[]);
  const save=useCallback((tl,al,wl)=>{const t=tl||todayLog,a={...(al||logs),[todayKey()]:t},w=wl||weightLog;setLogs(a);try{localStorage.setItem(STORAGE_KEY,JSON.stringify({logs:a,weightLog:w,profile}));}catch(e){}},[todayLog,logs,weightLog,profile]);

  const addMeal=(meal,type)=>{const u={...todayLog,meals:[...todayLog.meals,{...meal,type,time:new Date().toLocaleTimeString("he-IL",{hour:"2-digit",minute:"2-digit"})}],calories:todayLog.calories+meal.cal};setTodayLog(u);save(u);setShowMealPicker(null);};
  const addWater=()=>{const u={...todayLog,water:todayLog.water+1};setTodayLog(u);save(u);};
  const addExercise=ex=>{const u={...todayLog,exercise:[...todayLog.exercise,ex]};setTodayLog(u);save(u);};
  const logW=()=>{if(!newWeight)return;const nw=[...weightLog,{kg:Number(newWeight),date:todayKey()}];setWeightLog(nw);save(null,null,nw);setShowWeightInput(false);setNewWeight("");};

  // Voice → AI → Meal
  async function processVoice(text){
    setVoiceProcessing(true);setLastVoiceResult(null);
    const sys=`אתה מנתח מזון מומחה. תחשב קלוריות מדויק לפי מנות ישראליות סטנדרטיות. אתה יודע את הערכים התזונתיים של כל מאכל ישראלי ובינלאומי.
החזר JSON בלבד (בלי markdown):
{"items":[{"name":"שם","emoji":"🍳","cal":250,"protein":15,"carbs":20,"fat":10,"portion":"תיאור"}],"total_cal":250,"total_protein":15,"meal_type":"breakfast|lunch|dinner|snack","encouragement":"עידוד קצר","health_note":"טיפ ספציפי לשיפור הארוחה"}`;
    try{const raw=await callAI(sys,text);if(!raw)throw new Error();const parsed=JSON.parse(raw.replace(/```json|```/g,"").trim());setLastVoiceResult(parsed);
      const cal=parsed.total_cal||parsed.items.reduce((s,i)=>s+i.cal,0);
      const meal={name:parsed.items.map(i=>i.name).join(" + "),emoji:parsed.items.map(i=>i.emoji).join(""),cal,type:parsed.meal_type||"snack",protein:parsed.total_protein,desc:parsed.items.map(i=>`${i.emoji} ${i.name} (${i.cal})`).join(" · "),time:new Date().toLocaleTimeString("he-IL",{hour:"2-digit",minute:"2-digit"}),voiceLogged:true};
      const u={...todayLog,meals:[...todayLog.meals,meal],calories:todayLog.calories+cal};setTodayLog(u);save(u);
    }catch(e){setLastVoiceResult({error:true,message:"לא הצלחתי להבין. נסה שוב? 🤔"});}
    setVoiceProcessing(false);
  }

  // Fridge → AI → Recipe
  async function processFridge(text){
    setFridgeProcessing(true);setFridgeResult(null);
    const sys=`אתה שף-דיאטן ישראלי. המשתמש אומר מה יש במקרר. הצע 3 ארוחות בריאות, משביעות, וקלות (מקסימום 10 דק').
החזר JSON בלבד:
{"meals":[{"name":"שם","emoji":"🍳","cal":300,"protein":20,"time":"5 דק'","ingredients":["רכיב"],"steps":"הוראות ב-2 משפטים","health_tip":"למה זה בריא","satiety":"⭐⭐⭐⭐ (דירוג שובע 1-5)"}],"missing_tip":"מה כדאי לקנות להשלמה","encouragement":"עידוד חם"}`;
    try{const raw=await callAI(sys,text);if(!raw)throw new Error();setFridgeResult(JSON.parse(raw.replace(/```json|```/g,"").trim()));
    }catch(e){setFridgeResult({error:true,message:"לא הצלחתי לחשוב. נסה שוב? 🤔"});}
    setFridgeProcessing(false);
  }

  // Shopping list AI
  async function generateShoppingList(){
    setShopProcessing(true);setShopResult(null);
    const recentMeals=todayLog.meals.map(m=>m.name).join(", ");
    const sys=`אתה דיאטן-קנייני ישראלי. צור רשימת קניות שבועית בריאה ומשביעה לגבר בן ${age}, ${weight} ק"ג, יעד ${calTarget} קלוריות ביום. המטרה: ${profile.target}.
הוא עצלן ולא אוהב לבשל הרבה. הארוחות חייבות להיות פשוטות (מקסימום 10 דקות הכנה).
${recentMeals?"ארוחות אחרונות שלו: "+recentMeals:""}
החזר JSON בלבד:
{"categories":[{"name":"שם קטגוריה","emoji":"🥬","items":[{"name":"פריט","qty":"כמות","price_est":"הערכת מחיר","why":"למה חשוב"}]}],"budget_est":"הערכת תקציב כולל","weekly_meals":"3 רעיונות לארוחות מהרשימה","tips":"2-3 טיפים לקניות חכמות"}`;
    try{const raw=await callAI(sys,"צור רשימת קניות שבועית");if(!raw)throw new Error();setShopResult(JSON.parse(raw.replace(/```json|```/g,"").trim()));
    }catch(e){setShopResult({error:true,message:"לא הצלחתי ליצור רשימה. נסה שוב?"});}
    setShopProcessing(false);
  }

  // Recipe suggestions AI
  async function generateRecipes(){
    setRecipeProcessing(true);setRecipeResult(null);
    const sys=`אתה שף ישראלי שמתמחה באוכל בריא, משביע, וקל להכנה. צור 5 מתכונים פשוטים לגבר בן ${age}, ${weight} ק"ג, יעד ${calTarget} קלוריות.
כל מתכון צריך להיות: מקסימום 10 דקות הכנה, משביע, טעים, וזול.
החזר JSON בלבד:
{"recipes":[{"name":"שם","emoji":"🍳","cal":350,"protein":25,"time":"7 דק'","difficulty":"קל מאוד","ingredients":["רכיב + כמות"],"steps":["שלב 1","שלב 2","שלב 3"],"why_filling":"למה זה משביע","cost":"זול/בינוני","meal_type":"breakfast|lunch|dinner|snack"}],"shopping_for_all":"רשימת קניות משותפת לכל 5 המתכונים"}`;
    try{const raw=await callAI(sys,"תן 5 מתכונים פשוטים ומשביעים");if(!raw)throw new Error();setRecipeResult(JSON.parse(raw.replace(/```json|```/g,"").trim()));
    }catch(e){setRecipeResult({error:true,message:"לא הצלחתי. נסה שוב?"});}
    setRecipeProcessing(false);
  }

  async function getEncouragement(){
    setAiLoading(true);
    const msg=`מאמן בריאות חמים. דבר בעברית ל${profile.name}, גיל ${age}, ${weight} ק"ג. BMI: ${bmi.toFixed(1)}. היום: ${todayLog.calories} קל' (יעד ${calTarget}), ${todayLog.water} כוסות, ${todayLog.exercise.length} תרגילים. ארוחות: ${todayLog.meals.map(m=>m.name).join(", ")||"לא אכל"}. תן עידוד (2-3 משפטים), חם ומצחיק וספציפי.`;
    const text=await callAI("",msg);setAiMessage(text||encouragements[new Date().getMinutes()%encouragements.length]);setAiLoading(false);
  }

  const calPct=calTarget>0?(todayLog.calories/calTarget)*100:0;
  const todayWorkout=couchWorkouts[new Date().getDate()%couchWorkouts.length];
  const tabs=[{id:"home",emoji:"🏠",label:"בית"},{id:"food",emoji:"🎤",label:"יומן"},{id:"fridge",emoji:"🧊",label:"מקרר"},{id:"shop",emoji:"🛒",label:"קניות"},{id:"move",emoji:"🏃",label:"תנועה"},{id:"mood",emoji:"💪",label:"עידוד"}];

  return<div style={{minHeight:"100vh",background:T.bg,direction:"rtl",paddingBottom:90}}>
    {/* Header */}
    <div style={{background:`linear-gradient(135deg,${T.primary},${T.secondary})`,padding:"22px 20px 18px",color:"#fff"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div>
          <div style={{fontSize:11,opacity:0.9,letterSpacing:2}}>YALLA GILI 🚀</div>
          <div style={{fontSize:12,opacity:0.7,marginTop:2}}>{new Date().toLocaleDateString("he-IL",{weekday:"long",day:"numeric",month:"long"})}</div>
          <h1 style={{margin:"2px 0 0",fontSize:21,fontWeight:700}}>שלום {profile.name}! 😊</h1>
        </div>
        <div style={{position:"relative"}}><ProgressRing percent={calPct} size={56} stroke={5} color="#fff"/><div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",fontSize:11,fontWeight:700}}>{Math.round(calPct)}%</div></div>
      </div>
    </div>

    <div style={{padding:"14px 14px 0",maxWidth:500,margin:"0 auto"}}>

    {/* ═══ HOME ═══ */}
    {tab==="home"&&<div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:12}}>
        <Card style={{textAlign:"center",padding:12}}><div style={{fontSize:22}}>🔥</div><div style={{fontSize:20,fontWeight:700,color:calPct>110?T.danger:T.primary}}>{todayLog.calories}</div><div style={{fontSize:10,color:T.textLight}}>מתוך {calTarget}</div></Card>
        <Card style={{textAlign:"center",padding:12}} onClick={addWater}><div style={{fontSize:22}}>💧</div><div style={{fontSize:20,fontWeight:700,color:T.secondary}}>{todayLog.water}</div><div style={{fontSize:10,color:T.textLight}}>מתוך {waterCups}</div><div style={{fontSize:8,color:T.secondary}}>לחץ!</div></Card>
        <Card style={{textAlign:"center",padding:12}}><div style={{fontSize:22}}>⚡</div><div style={{fontSize:20,fontWeight:700,color:T.success}}>{todayLog.exercise.length}</div><div style={{fontSize:10,color:T.textLight}}>פעילויות</div></Card>
      </div>
      <Card><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><div><div style={{fontSize:12,color:T.textLight}}>BMI</div><div style={{fontSize:26,fontWeight:700,color:bmiInfo.color}}>{bmi.toFixed(1)}</div><div style={{fontSize:12,color:bmiInfo.color,fontWeight:600}}>{bmiInfo.text}</div></div><div style={{textAlign:"left"}}><div style={{fontSize:12,color:T.textLight}}>משקל</div><div style={{fontSize:20,fontWeight:700}}>{weight} ק״ג</div>{!showWeightInput?<button onClick={()=>setShowWeightInput(true)} style={{...baseBtn,padding:"5px 12px",fontSize:11,background:T.primaryLight,color:T.primary}}>עדכון</button>:<div style={{display:"flex",gap:5,marginTop:4}}><input type="number" value={newWeight} onChange={e=>setNewWeight(e.target.value)} style={{...inputStyle,padding:"5px 8px",fontSize:13,width:65}}/><button onClick={logW} style={{...baseBtn,padding:"5px 8px",fontSize:11,background:T.success,color:"#fff"}}>✓</button></div>}</div></div></Card>
      <h3 style={{fontSize:15,margin:"16px 0 8px"}}>📋 ארוחות היום</h3>
      {todayLog.meals.length===0?<Card style={{textAlign:"center",padding:20,color:T.textLight}}><div style={{fontSize:32,marginBottom:6}}>🎤</div><div style={{fontSize:14}}>עדיין לא הוספת</div><button onClick={()=>setTab("food")} style={{...baseBtn,marginTop:10,background:T.primary,color:"#fff",fontSize:13,padding:"10px 20px"}}>הקלט מה אכלת</button></Card>
      :todayLog.meals.map((m,i)=><Card key={i} style={{padding:12}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><div style={{flex:1}}><span style={{fontSize:16,marginLeft:4}}>{m.emoji}</span><span style={{fontWeight:600,fontSize:13}}>{m.name}</span>{m.voiceLogged&&<span style={{fontSize:9,color:T.secondary}}> 🎤</span>}</div><div style={{textAlign:"left"}}><div style={{fontWeight:700,color:T.primary,fontSize:14}}>{m.cal} קל׳</div>{m.protein&&<div style={{fontSize:10,color:T.secondary}}>{m.protein}g חלבון</div>}<div style={{fontSize:10,color:T.textLight}}>{m.time}</div></div></div></Card>)}
      <Card onClick={()=>{setTab("move");setActiveWorkout(todayWorkout);}} style={{background:"linear-gradient(135deg,#1a1a2e,#16213e)",color:"#fff",cursor:"pointer",marginTop:12}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><div><div style={{fontSize:11,color:T.secondary,fontWeight:600,marginBottom:4}}>💡 אימון 5 דק' מהכיסא</div><div style={{fontSize:16,fontWeight:700}}>{todayWorkout.emoji} {todayWorkout.name}</div><div style={{fontSize:12,opacity:0.7,marginTop:4}}>{todayWorkout.steps.length} תרגילים. בלי לקום.</div></div><div style={{fontSize:28}}>▶️</div></div></Card>
      <Card style={{background:`linear-gradient(135deg,${T.secondaryLight},${T.primaryLight})`,marginTop:8}}><div style={{fontSize:13,fontWeight:600,marginBottom:6}}>💬 הודעה</div><div style={{fontSize:14,lineHeight:1.7}}>{encouragements[new Date().getDate()%encouragements.length]}</div></Card>
      {weightLog.length>1&&<><h3 style={{fontSize:15,margin:"16px 0 8px"}}>📉 מעקב משקל</h3><Card><div style={{display:"flex",gap:5,alignItems:"flex-end",height:70}}>{weightLog.slice(-10).map((w,i,a)=>{const mn=Math.min(...a.map(x=>x.kg)),mx=Math.max(...a.map(x=>x.kg)),rng=mx-mn||1,h=((w.kg-mn)/rng)*50+20;return<div key={i} style={{flex:1,textAlign:"center"}}><div style={{fontSize:8,color:T.textLight}}>{w.kg}</div><div style={{height:h,background:`linear-gradient(to top,${T.primary},${T.secondary})`,borderRadius:5}}/><div style={{fontSize:7,color:T.textLight}}>{w.date.slice(5)}</div></div>})}</div></Card></>}
    </div>}

    {/* ═══ VOICE LOG ═══ */}
    {tab==="food"&&<div>
      <h2 style={{fontSize:19,margin:"0 0 4px"}}>🎤 יומן קולי</h2>
      <p style={{color:T.textLight,fontSize:12,margin:"0 0 14px"}}>ספר מה אכלת — מחשב קלוריות, חלבון, ונותן טיפים!</p>
      <VoiceRecorder onResult={processVoice} isProcessing={voiceProcessing} placeholder="ספר מה אכלת" buttonLabel="✅ הוסף ליומן"/>
      <Card style={{background:"#f9f9f9"}}><div style={{fontSize:13,fontWeight:600,marginBottom:6}}>⌨️ או כתוב</div><textarea value={inputText} onChange={e=>setInputText(e.target.value)} placeholder='"אכלתי פיתה עם חומוס וסלט"' style={{...inputStyle,minHeight:50,resize:"none",fontSize:14,lineHeight:1.5}}/><button onClick={()=>{if(inputText.trim()){processVoice(inputText.trim());setInputText("");}}} disabled={!inputText.trim()||voiceProcessing} style={{...baseBtn,background:T.secondary,color:"#fff",width:"100%",marginTop:8,fontSize:14,opacity:(!inputText.trim()||voiceProcessing)?0.5:1}}>{voiceProcessing?"⏳":"📝 הוסף"}</button></Card>
      {lastVoiceResult&&!lastVoiceResult.error&&<Card style={{background:"#E8F5E9",border:"2px solid #A5D6A7"}}><div style={{fontSize:15,fontWeight:700,color:T.success,marginBottom:8}}>✅ נוסף!</div>{lastVoiceResult.items?.map((it,i)=><div key={i} style={{display:"flex",justifyContent:"space-between",padding:"5px 0",borderBottom:i<lastVoiceResult.items.length-1?"1px solid #C8E6C9":"none"}}><span>{it.emoji} {it.name}</span><span style={{fontSize:13}}><span style={{fontWeight:600,color:T.primary}}>{it.cal} קל׳</span>{it.protein&&<span style={{color:T.secondary,marginRight:6}}> · {it.protein}g</span>}</span></div>)}<div style={{marginTop:8,paddingTop:6,borderTop:"1px solid #C8E6C9",display:"flex",justifyContent:"space-between",fontWeight:700}}><span>סה״כ</span><span style={{color:T.primary}}>{lastVoiceResult.total_cal} קל׳{lastVoiceResult.total_protein&&` · ${lastVoiceResult.total_protein}g חלבון`}</span></div>{lastVoiceResult.encouragement&&<div style={{marginTop:8,fontSize:13,background:"#fff",borderRadius:10,padding:10,lineHeight:1.5}}>💬 {lastVoiceResult.encouragement}</div>}{lastVoiceResult.health_note&&<div style={{marginTop:6,fontSize:12,color:T.secondary}}>💡 {lastVoiceResult.health_note}</div>}</Card>}
      {lastVoiceResult?.error&&<Card style={{background:"#FFF3E0",textAlign:"center"}}><div style={{fontSize:24,marginBottom:6}}>🤔</div><div>{lastVoiceResult.message}</div></Card>}
      <Card style={{marginTop:8}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}><span style={{fontWeight:600,fontSize:14}}>סה״כ</span><span style={{fontWeight:700,color:calPct>110?T.danger:T.primary,fontSize:14}}>{todayLog.calories}/{calTarget}</span></div><div style={{height:10,background:"#f0f0f0",borderRadius:5,overflow:"hidden"}}><div style={{height:"100%",width:`${Math.min(calPct,100)}%`,background:calPct>110?T.danger:`linear-gradient(90deg,${T.secondary},${T.primary})`,borderRadius:5,transition:"width 0.5s"}}/></div></Card>
    </div>}

    {/* ═══ FRIDGE ═══ */}
    {tab==="fridge"&&<div>
      <h2 style={{fontSize:19,margin:"0 0 4px"}}>🧊 מה יש במקרר?</h2>
      <p style={{color:T.textLight,fontSize:12,margin:"0 0 14px"}}>ספר מה יש — נציע ארוחה משביעה!</p>
      <VoiceRecorder onResult={processFridge} isProcessing={fridgeProcessing} placeholder="מה יש במקרר?" buttonLabel="🍳 מה להכין?"/>
      <Card style={{background:"#f9f9f9"}}><div style={{fontSize:13,fontWeight:600,marginBottom:6}}>⌨️ או כתוב</div><textarea value={fridgeText} onChange={e=>setFridgeText(e.target.value)} placeholder='"ביצים, עגבניות, גבינה, לחם, חסה..."' style={{...inputStyle,minHeight:60,resize:"none",fontSize:14,lineHeight:1.5}}/><button onClick={()=>{if(fridgeText.trim()){processFridge(fridgeText.trim());setFridgeText("");}}} disabled={!fridgeText.trim()||fridgeProcessing} style={{...baseBtn,background:T.primary,color:"#fff",width:"100%",marginTop:8,fontSize:14,opacity:(!fridgeText.trim()||fridgeProcessing)?0.5:1}}>{fridgeProcessing?"⏳ חושב...":"🍳 מה אפשר להכין?"}</button></Card>
      {fridgeResult&&!fridgeResult.error&&<div>{fridgeResult.meals?.map((m,i)=><Card key={i} style={{border:`2px solid ${T.secondaryLight}`}}><div style={{fontSize:17,fontWeight:700,marginBottom:4}}>{m.emoji} {m.name}</div><div style={{fontSize:12,color:T.secondary,marginBottom:4}}>⏱ {m.time} · 🔥 {m.cal} קל׳{m.protein&&` · 💪 ${m.protein}g חלבון`}</div>{m.satiety&&<div style={{fontSize:12,marginBottom:6}}>שובע: {m.satiety}</div>}<div style={{fontSize:12,color:T.textLight,marginBottom:4}}>🛒 {m.ingredients?.join(", ")}</div><div style={{fontSize:13,lineHeight:1.7,background:"#f9f9f9",borderRadius:10,padding:10}}>{m.steps}</div>{m.health_tip&&<div style={{fontSize:12,color:T.success,marginTop:6}}>💚 {m.health_tip}</div>}<button onClick={()=>addMeal({name:m.name,emoji:m.emoji,cal:m.cal,protein:m.protein,desc:m.steps},"lunch")} style={{...baseBtn,background:T.success,color:"#fff",width:"100%",marginTop:10,fontSize:14,padding:"10px"}}>✅ הכנתי! הוסף ליומן</button></Card>)}
        {fridgeResult.missing_tip&&<Card style={{background:T.primaryLight}}><div style={{fontSize:13,fontWeight:600}}>🛒 שווה לקנות:</div><div style={{fontSize:13,marginTop:4,lineHeight:1.6}}>{fridgeResult.missing_tip}</div></Card>}
        {fridgeResult.encouragement&&<Card style={{background:T.secondaryLight,textAlign:"center"}}><div style={{fontSize:14,lineHeight:1.6}}>💬 {fridgeResult.encouragement}</div></Card>}
      </div>}
      {fridgeResult?.error&&<Card style={{background:"#FFF3E0",textAlign:"center"}}><div style={{fontSize:24,marginBottom:6}}>🤔</div><div>{fridgeResult.message}</div></Card>}
      {!fridgeResult&&<Card style={{background:"#f0f9ff",border:"1px dashed #bee3f8"}}><div style={{fontSize:14,fontWeight:600,marginBottom:8}}>💡 טיפ</div><div style={{fontSize:13,lineHeight:1.7,color:T.textLight}}>תפרט כמה שיותר! "ביצים, עגבניות, מלפפון, חומוס, פיתה, גבינה 5%, לימון, שמן זית..."</div></Card>}
    </div>}

    {/* ═══ SHOPPING & RECIPES ═══ */}
    {tab==="shop"&&<div>
      <h2 style={{fontSize:19,margin:"0 0 4px"}}>🛒 קניות ומתכונים</h2>
      <p style={{color:T.textLight,fontSize:12,margin:"0 0 14px"}}>רשימת קניות חכמה + מתכונים משביעים</p>

      {/* Two action cards */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
        <Card onClick={()=>!shopProcessing&&generateShoppingList()} style={{textAlign:"center",padding:20,cursor:"pointer",background:shopProcessing?"#f5f5f5":T.card}}>
          <div style={{fontSize:36,marginBottom:8}}>📋</div>
          <div style={{fontWeight:700,fontSize:14}}>{shopProcessing?"⏳ יוצר...":"רשימת קניות שבועית"}</div>
          <div style={{fontSize:11,color:T.textLight,marginTop:4}}>מותאמת בדיוק ליעד שלך</div>
        </Card>
        <Card onClick={()=>!recipeProcessing&&generateRecipes()} style={{textAlign:"center",padding:20,cursor:"pointer",background:recipeProcessing?"#f5f5f5":T.card}}>
          <div style={{fontSize:36,marginBottom:8}}>👨‍🍳</div>
          <div style={{fontWeight:700,fontSize:14}}>{recipeProcessing?"⏳ חושב...":"5 מתכונים פשוטים"}</div>
          <div style={{fontSize:11,color:T.textLight,marginTop:4}}>משביעים וקלים להכנה</div>
        </Card>
      </div>

      {/* Shopping list result */}
      {shopResult&&!shopResult.error&&<div>
        <h3 style={{fontSize:16,margin:"10px 0 8px"}}>📋 רשימת קניות שבועית</h3>
        {shopResult.categories?.map((cat,i)=><Card key={i}>
          <div style={{fontSize:16,fontWeight:700,marginBottom:10}}>{cat.emoji} {cat.name}</div>
          {cat.items?.map((item,j)=><div key={j} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 0",borderBottom:j<cat.items.length-1?"1px solid #f0f0f0":"none"}}>
            <div><span style={{fontWeight:600}}>{item.name}</span><span style={{fontSize:12,color:T.textLight,marginRight:6}}> · {item.qty}</span></div>
            <div style={{fontSize:11,color:T.secondary}}>{item.price_est}</div>
          </div>)}
        </Card>)}
        {shopResult.budget_est&&<Card style={{background:T.primaryLight,textAlign:"center"}}><div style={{fontSize:14,fontWeight:700}}>💰 תקציב משוער: {shopResult.budget_est}</div></Card>}
        {shopResult.weekly_meals&&<Card style={{background:T.secondaryLight}}><div style={{fontSize:14,fontWeight:600,marginBottom:6}}>🍽️ רעיונות לארוחות מהרשימה:</div><div style={{fontSize:13,lineHeight:1.8}}>{shopResult.weekly_meals}</div></Card>}
        {shopResult.tips&&<Card><div style={{fontSize:14,fontWeight:600,marginBottom:6}}>💡 טיפים לקניות:</div><div style={{fontSize:13,lineHeight:1.8,color:T.textLight}}>{shopResult.tips}</div></Card>}
      </div>}
      {shopResult?.error&&<Card style={{background:"#FFF3E0",textAlign:"center"}}>{shopResult.message}</Card>}

      {/* Recipe results */}
      {recipeResult&&!recipeResult.error&&<div>
        <h3 style={{fontSize:16,margin:"16px 0 8px"}}>👨‍🍳 מתכונים משביעים</h3>
        {recipeResult.recipes?.map((r,i)=><Card key={i} style={{border:`2px solid ${T.secondaryLight}`}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
            <div style={{flex:1}}>
              <div style={{fontSize:17,fontWeight:700,marginBottom:4}}>{r.emoji} {r.name}</div>
              <div style={{fontSize:12,color:T.secondary,marginBottom:6}}>⏱ {r.time} · 🔥 {r.cal} קל׳{r.protein&&` · 💪 ${r.protein}g`} · {r.difficulty}</div>
              {r.why_filling&&<div style={{fontSize:12,color:T.success,marginBottom:8}}>😋 {r.why_filling}</div>}
              <div style={{fontSize:12,color:T.textLight,marginBottom:6}}>🛒 {r.ingredients?.join(", ")}</div>
              <div style={{background:"#f9f9f9",borderRadius:10,padding:10}}>
                {r.steps?.map((s,j)=><div key={j} style={{fontSize:13,lineHeight:1.7,paddingBottom:4}}><span style={{fontWeight:600,color:T.primary}}>{j+1}.</span> {s}</div>)}
              </div>
            </div>
          </div>
          <button onClick={()=>addMeal({name:r.name,emoji:r.emoji,cal:r.cal,protein:r.protein,desc:r.steps?.join(" ")},"lunch")} style={{...baseBtn,background:T.success,color:"#fff",width:"100%",marginTop:10,fontSize:14,padding:"10px"}}>✅ הכנתי!</button>
        </Card>)}
        {recipeResult.shopping_for_all&&<Card style={{background:T.primaryLight}}><div style={{fontSize:14,fontWeight:600,marginBottom:6}}>🛒 רשימת קניות לכל 5 המתכונים:</div><div style={{fontSize:13,lineHeight:1.8}}>{recipeResult.shopping_for_all}</div></Card>}
      </div>}
      {recipeResult?.error&&<Card style={{background:"#FFF3E0",textAlign:"center"}}>{recipeResult.message}</Card>}

      {!shopResult&&!recipeResult&&<Card style={{background:"#f0f9ff",border:"1px dashed #bee3f8"}}><div style={{fontSize:14,fontWeight:600,marginBottom:8}}>ℹ️ איך זה עובד?</div><div style={{fontSize:13,lineHeight:1.8,color:T.textLight}}>
        <b>📋 רשימת קניות</b> — מותאמת לגיל, משקל, ויעד הקלוריות שלך. כוללת הערכת מחירים וטיפים.<br/><br/>
        <b>👨‍🍳 מתכונים</b> — 5 ארוחות פשוטות (מקסימום 10 דק'), משביעות, עם רשימת קניות משותפת.<br/><br/>
        הכל מחושב ב-AI לפי הנתונים שלך!
      </div></Card>}
    </div>}

    {/* ═══ MOVE ═══ */}
    {tab==="move"&&<div>
      <h2 style={{fontSize:19,margin:"0 0 4px"}}>🏃 תנועה</h2>
      <p style={{color:T.textLight,fontSize:12,margin:"0 0 14px"}}>בלי ציוד, בלי לזוז הרבה</p>
      {activeWorkout?<div><button onClick={()=>setActiveWorkout(null)} style={{...baseBtn,background:"#eee",color:T.text,marginBottom:12,fontSize:13,padding:"8px 16px"}}>← חזרה</button><WorkoutPlayer workout={activeWorkout} onComplete={w=>addExercise({name:w.name,cal:35,emoji:w.emoji,duration:"5 דק'"})}/></div>
      :<div>
        <h3 style={{fontSize:15,margin:"0 0 10px"}}>🪑 5 דקות מהכיסא</h3>
        {couchWorkouts.map((w,i)=>{const done=todayLog.exercise.some(e=>e.name===w.name);const isToday=i===new Date().getDate()%couchWorkouts.length;return<Card key={i} onClick={()=>!done&&setActiveWorkout(w)} style={{cursor:done?"default":"pointer",opacity:done?0.6:1,background:isToday?"linear-gradient(135deg,#1a1a2e,#16213e)":T.card,color:isToday?"#fff":T.text}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><div><div style={{fontSize:16,fontWeight:700}}>{w.emoji} {w.name}{done?" ✅":""}</div><div style={{fontSize:12,opacity:0.7,marginTop:4}}>{w.steps.length} תרגילים · 5 דק' · בלי לקום</div>{isToday&&!done&&<div style={{fontSize:11,color:T.secondary,fontWeight:600,marginTop:4}}>⭐ מומלץ!</div>}</div>{!done&&<div style={{fontSize:24}}>▶️</div>}</div></Card>})}
        <h3 style={{fontSize:15,margin:"18px 0 10px"}}>🚶 תנועה נוספת</h3>
        {lazyExercises.map((ex,i)=>{const done=todayLog.exercise.some(e=>e.name===ex.name);return<Card key={i} style={{opacity:done?0.6:1,padding:14}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><div><div style={{fontSize:16,fontWeight:600}}><span style={{marginLeft:4}}>{ex.emoji}</span>{ex.name}{done&&" ✅"}</div><div style={{fontSize:12,color:T.textLight,marginTop:3}}>{ex.tip}</div><div style={{fontSize:11,color:T.secondary,marginTop:3}}>⏱ {ex.duration} · 🔥 {ex.cal}</div></div>{!done&&<button onClick={()=>addExercise(ex)} style={{...baseBtn,padding:"8px 14px",fontSize:12,background:T.success,color:"#fff",flexShrink:0}}>עשיתי!</button>}</div></Card>})}
        {todayLog.exercise.length>0&&<Card style={{background:T.secondaryLight,textAlign:"center"}}><div style={{fontSize:18,fontWeight:700,color:T.secondary}}>🎉 {todayLog.exercise.length} פעילויות!</div><div style={{fontSize:13,marginTop:4}}>שרפת כ-{todayLog.exercise.reduce((s,e)=>s+(e.cal||0),0)} קלוריות!</div></Card>}
      </div>}
    </div>}

    {/* ═══ MOOD ═══ */}
    {tab==="mood"&&<div>
      <h2 style={{fontSize:19,margin:"0 0 4px"}}>💪 עידוד</h2>
      <Card style={{background:"linear-gradient(135deg,#667eea,#764ba2)",color:"#fff"}}><div style={{fontSize:13,fontWeight:600,marginBottom:8}}>🤖 המאמן שלך</div>{aiMessage?<div style={{fontSize:15,lineHeight:1.8,marginBottom:10}}>{aiMessage}</div>:<div style={{fontSize:13,opacity:0.9,marginBottom:10}}>לחץ וקבל עידוד אישי</div>}<button onClick={getEncouragement} disabled={aiLoading} style={{...baseBtn,background:"rgba(255,255,255,0.2)",color:"#fff",border:"2px solid rgba(255,255,255,0.4)",width:"100%",fontSize:14}}>{aiLoading?"⏳":aiMessage?"🔄 עוד!":"✨ תעודד אותי!"}</button></Card>
      {[{e:"🧠",t:"למה התחלת",d:"הבריאות שלך שווה כל מאמץ."},{e:"🎯",t:"מטרות קטנות",d:"היום עוד כוס מים."},{e:"🤗",t:"תהיה עדין",d:"אכלת לא בריא? אתה אנושי."},{e:"📊",t:"התקדמות",d:`התחלת מ-${profile.weight} ק"ג. ${weightLog.length>1?`עכשיו ${weight}. `:""}מתקדם!`}].map((c,i)=><Card key={i}><div style={{fontSize:16,fontWeight:600,marginBottom:4}}>{c.e} {c.t}</div><div style={{fontSize:13,color:T.textLight,lineHeight:1.6}}>{c.d}</div></Card>)}
      <Card style={{background:T.primaryLight,textAlign:"center",padding:22}}><div style={{fontSize:26,marginBottom:6}}>🌈</div><div style={{fontSize:16,fontWeight:600,lineHeight:1.8}}>"אני בוחר בבריאות שלי.<br/>אני ראוי להרגיש טוב."</div></Card>
    </div>}

    </div>

    {/* Nav */}
    <div style={{position:"fixed",bottom:0,left:0,right:0,background:"#fff",boxShadow:"0 -2px 20px rgba(0,0,0,0.08)",display:"flex",justifyContent:"space-around",padding:"4px 0 max(4px,env(safe-area-inset-bottom))",zIndex:100}}>
      {tabs.map(t=><button key={t.id} onClick={()=>{setTab(t.id);setActiveWorkout(null);}} style={{background:"none",border:"none",padding:"4px 6px",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:0,transform:tab===t.id?"scale(1.1)":"scale(1)",transition:"transform 0.15s"}}>
        <span style={{fontSize:17}}>{t.emoji}</span>
        <span style={{fontSize:8,fontWeight:tab===t.id?700:400,color:tab===t.id?T.primary:T.textLight}}>{t.label}</span>
      </button>)}
    </div>
  </div>;
}

// ─── ROOT ───────────────────────────────────────────────────────
export default function App(){
  const[profile,setProfile]=useState(null);
  useEffect(()=>{try{const s=localStorage.getItem(STORAGE_KEY);if(s){const p=JSON.parse(s);if(p.profile)setProfile(p.profile);}}catch(e){}},[]);
  const onboard=data=>{setProfile(data);try{localStorage.setItem(STORAGE_KEY,JSON.stringify({profile:data,logs:{},weightLog:[{kg:Number(data.weight),date:todayKey()}]}));}catch(e){}};
  if(!profile)return<Onboarding onComplete={onboard}/>;
  return<Dashboard profile={profile}/>;
}
