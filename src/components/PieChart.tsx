import { Pie, PieChart } from 'recharts';
import { supabase } from "../utils/supabase";
import { useEffect } from 'react';

async function updateData(payload:{email:string;sad_path_segments:Array<{name:string; value:number}>}){
  const { data, error } = await supabase
  .from('ChartPreferences')
  .upsert(payload, { onConflict: 'email' })
  .select();
  return {data,error};
} 
const data01 = [
  { name: 'Verbal Agression', value: 400},
  { name: 'Group B', value: 300 },
  { name: 'Group C', value: 300 },
  { name: 'Group D', value: 200 },
];
const data02 = [
  { name: 'A1', value: 100 },
  { name: 'A2', value: 300 },
  { name: 'B1', value: 100 },
  { name: 'B2', value: 80 },
  { name: 'B3', value: 40 },
  { name: 'B4', value: 30 },
  { name: 'B5', value: 50 },
  { name: 'C1', value: 100 },
  { name: 'C2', value: 200 },
  { name: 'D1', value: 150 },
  { name: 'D2', value: 50 },
];
import {useState} from 'react';
import { Input } from './ui/Input';
import { Select } from './ui/Select';


export default function TwoLevelPieChart({ isAnimationActive = true }: { isAnimationActive?: boolean }) {
  const [email,setEmail] = useState<string>("");
  const [value,setValue]= useState<Array<{name:string; value:number}>>(data01);
  useEffect(()=>{
    if(email.length>0){
      (async ()=>{
      const {data,error} = await supabase.from('ChartPreferences')
        .select('*')
        .eq('email',email);
        if(error===null && typeof data!=="undefined" && data.length>0){
          setValue(data[0].sad_path_segments);
        }
      })();

    }
  },[email])
  const initialValue = value;
  return (<>
    <PieChart
      style={{ width: '100%', height: '100%', maxWidth: '500px', maxHeight: '80vh', aspectRatio: 1 }}
      responsive
    >
      <Pie
        data={value}
        dataKey="value"
        cx="50%"
        cy="50%"
        innerRadius="20%"
        fill="#8884d8"
        label
        isAnimationActive={isAnimationActive}
      />
      <Pie
        data={data02}
        dataKey="value"
        cx="50%"
        cy="50%"
        innerRadius="60%"
        outerRadius="80%"
        fill="#82ca9d"
        label
        isAnimationActive={isAnimationActive}
      />
    </PieChart>
    <Input type="email" placeholder="Email to Change Value in Pie" m-2 onChange={(e)=>setEmail(e.target.value)} />
     {/* {validateEmail(email)?<Select>Select value to change<Select/>:<></>}  */}
    {data01.map(({name},idx)=>(
      <div className='flex flex-row items-center justify-center gap-2' key={name+value}>
        <label>{name}</label>
        <Input type="number" value={value[idx].value} onChange={(e)=>setValue(prev=>{
          let n = [...prev]
          n[idx]={name:n[idx].name,value:Number(e.target.value)};
          return n;  
        })}/>
      </div>)
    )}
    <button className='border-2 bg-green-300 px-10 py-2 rounded-lg mb-4' disabled={email.trim().length==0} 
    onClick={()=>updateData({email,sad_path_segments:value})}
    >Submit</button>
    </>
  );
}
