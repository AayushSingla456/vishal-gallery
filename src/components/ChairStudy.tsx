"use client";
import paths from "./lounge.json";
import { useState } from "react";

export default function ChairStudy() {
  const [part, set] = useState("Chair");
  const names = ["Frame", "Arms", "Backrest", "Seat"];
  return (
    <div className="study" onPointerLeave={() => set("Chair")}>
      <svg
        viewBox="34 -32 332 374"
        role="img"
        aria-label="Illustrated chair assembly"
      >
        {paths.map(([outline, seam], i) => {
          const name = names[i <= 4 ? 0 : i === 6 ? 2 : i === 7 ? 3 : 1];
          return (
            <g
              key={i}
              className={name + (part === name ? " chosen" : "")}
              onPointerEnter={() => set(name)}
            >
              <path d={outline} />
              <path d={seam} fill="none" opacity=".55" />
            </g>
          );
        })}
      </svg>
      <div className="choice">
        {names.map((name) => (
          <button
            key={name}
            aria-pressed={part === name}
            onClick={() => set(name === part ? "Chair" : name)}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
