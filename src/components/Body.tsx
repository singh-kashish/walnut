import AreaChart from "./AreaChart";
import PieChart from "./PieChart";
function Body(){
  return(<div className="flex flex-col items-center justify-center min-w-full">
  <AreaChart/>
  <PieChart/>
  </div>);  
};
export default Body;