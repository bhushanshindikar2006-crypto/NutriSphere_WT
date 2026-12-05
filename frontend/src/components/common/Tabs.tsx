import { ReactNode } from "react";

export interface TabItem {
  id: string;
  label: string;
  icon?: ReactNode;
}

interface TabsProps {
  tabs?: TabItem[];
  activeTab: string;
  onChange: (id: string) => void;
}

export default function Tabs({ tabs = [], activeTab, onChange }: TabsProps) {
  return (
    <div className="ns-tabs-bar" role="tablist">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`ns-tab-btn ${isActive ? "is-active" : ""}`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
