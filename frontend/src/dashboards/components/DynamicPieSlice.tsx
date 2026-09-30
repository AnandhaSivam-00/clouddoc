import { Sector } from 'recharts';

export const DynamicPieSlice = (props: any) => {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill, isActive } = props;

  return (
    <Sector
      cx={cx}
      cy={cy}
      innerRadius={innerRadius}
      startAngle={startAngle}
      endAngle={endAngle}
      fill={isActive ? 'red' : fill}
      outerRadius={isActive ? outerRadius + 5 : outerRadius}
      stroke="white" 
      strokeWidth={0.7}
      strokeLinejoin="round"
      style={{ transition: 'all 0.3s ease-in-out', cursor: 'pointer' }}
    />
  );
};