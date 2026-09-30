import { FC } from "react";

export const CustomXAxisTick: FC<{
    x: any,
    y: any,
    payload: any
}> = ({ x, y, payload }) => {
  // payload.value holds your string (e.g., "Anandhasivam V S (super-admin)")
  
  // Split the string into an array right before the opening parenthesis
  const parts = payload.value.split(" ("); 
  const name = parts[0]; 
  const role = parts[1] ? `(${parts[1]}` : "";

  return (
    <g transform={`translate(${x},${y})`}>
      <text x={0} y={0} dy={16} textAnchor="middle" className="fill-white/50 text-[0.6rem]! lg:text-[0.7rem]! inline">
        <tspan x="0" dy="6">{name}</tspan>
        {role && <tspan x="0" dy="14">{role}</tspan>}
      </text>
    </g>
  );
};