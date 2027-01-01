import Storage from "@react-native-async-storage/async-storage"
import {Data,RequestItem,attendanceClosed,taskStates} from "./model"
const key='offline-demo-v1'
export const demoAccounts:Record<string,string>=JSON.parse(process.env.EXPO_PUBLIC_DEMO_ACCOUNTS||'{}')
export const demo=!!demoAccounts.employee
function seed():Data{
 const now=Date.now()
 return {shifts:[],requests:[],profile:{employeeId:'EMP-001',email:'employee@wazeer.test',phone:'+12025550101',department:'Operations',manager:'Karim Hassan',branch:'Head office'},announcements:[{id:now,demo:true,title:'Welcome to the employee portal',body:'Open the bell to read company news and track request decisions.'}],
 tasks:[
 {id:1,title:'Review your timesheet',description:'Check this week’s attendance and report missing entries to your manager.',status:'In progress',assignedBy:'Manager',due:now},
 {id:2,title:'Prepare the team update',description:'Summarize completed work and open items for the next team meeting.',status:'To do',assignedBy:'Manager',due:now+172800000},
 {id:3,title:'Confirm emergency contacts',description:'Verify your emergency contact details with HR.',status:'To do',assignedBy:'HR',due:now+345600000},
 {id:4,title:'Read the leave policy',description:'Review the annual leave policy in the employee handbook.',status:'Completed',assignedBy:'HR',due:now-86400000}]}
}
export async function localDemo(path:string,p:any,role:string):Promise<{ok:boolean;status:number;json:()=>Promise<any>}>{
 const reply=(body:object,status=200)=>({ok:status===200,status,json:async()=>body})
 if(path==='login'){
 const id=String(p.identifier).trim().toLowerCase()
 const name=['employee','manager','hr'].find((u,i)=>[u,u+'@wazeer.test','+1202555010'+(i+1)].includes(id))
 return name&&demoAccounts[name]===p.password?reply({role:name,token:name}):reply({error:'Invalid sign-in'},401)
 }
 if(path==='logout')return reply({})
 const stored=await Storage.getItem(key)
 const data:Data=stored?JSON.parse(stored):seed()
 const now=Date.now()
 const r=data.requests.find(x=>x.id===p.id)
 const task=data.tasks?.find(x=>x.id===p.id)
 const invalid=()=>reply({error:'Invalid request'},400)
 if(path==='decision'&&role!=='employee'&&r?.stage===role&&r?.status==='Pending'){
 if(role==='manager')r.managerAt=now;else r.hrAt=now
 if(!p.approve)r.status='Rejected';else if(role==='manager')r.stage='hr';else r.status='Approved'
 }else if(path==='announce'&&role==='hr')data.announcements?.unshift({id:now,title:p.title,body:p.body})
 else if(path!=='state'){
 if(role!=='employee')return invalid()
 if(path==='punch'){
 const last=data.shifts[0]
 if(p.out){if(!last||last.end)return invalid();last.end=now}
 else {if((last&&!last.end)||attendanceClosed(data.shifts,new Date()))return invalid();data.shifts.unshift({start:now})}
 }else if(path==='request')data.requests.unshift({...p as RequestItem,id:now,status:'Pending',stage:'manager'})
 else if(path==='cancel'&&r?.status==='Pending')r.status='Cancelled'
 else if(path==='read-announcement'){const a=data.announcements?.find(x=>x.id===p.id);if(a)a.read=true}
 else if(task&&path==='task-note'&&p.text.trim()){(task.history??=[]).unshift({type:'note',at:now,text:p.text.trim()})}
 else if(task&&path==='task'&&taskStates.includes(p.status)){(task.history??=[]).unshift({type:'status',at:now,from:task.status,to:p.status});task.status=p.status}
 else return invalid()
 }
 if(!stored||path!=='state')await Storage.setItem(key,JSON.stringify(data))
 return reply(role==='employee'?data:{shifts:[],requests:data.requests.filter(x=>x.stage===role&&x.status==='Pending')})
}
