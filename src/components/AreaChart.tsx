import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

// #region Sample data
const data = [
  {
    name: 'Page A',
    uv: 500,
    pv: 2400,
    amt: 2400,
  },
  {
    name: 'Page B',
    uv: 750,
    pv: 1398,
    amt: 2210,
  },
  {
    name: 'Page C',
    uv: 2250,
    pv: 9800,
    amt: 2290,
  },
  {
    name: 'Page D',
    uv: 2900,
    pv: 3908,
    amt: 2000,
  },
  {
    name: 'Page E',
    uv: 1500,
    pv: 4800,
    amt: 2181,
  },
  {
    name: 'Page F',
    uv: 750,
    pv: 3800,
    amt: 2500,
  },
  {
    name: 'Page G',
    uv: 715,
    pv: 4300,
    amt: 2100,
  },
  {
    name: 'Page H',
    uv: 735,
    pv: 4300,
    amt: 2100,
  },
];

// #endregion
const SimpleAreaChart = () => {
  return (
    <AreaChart
      style={{ width: '100%', maxWidth: '700px', maxHeight: '70vh', aspectRatio: 1.618 }}
      responsive
      data={data}
      margin={{
        top: 20,
        right: 0,
        left: 0,
        bottom: 0,
      }}
    >
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis dataKey="name" />
      <YAxis width="auto" />
      <Tooltip />
      <Area type="monotone" dataKey="uv" stroke="#73b9ee" fill="#86cefa" />
    </AreaChart>
  );
};

export default SimpleAreaChart;