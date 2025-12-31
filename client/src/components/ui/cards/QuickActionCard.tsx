import React from 'react';

interface QuickActionCardProps {
  label: string;
  onClick: () => void | Promise<void>;
}

const QuickActionCard: React.FC<QuickActionCardProps> = ({ label, onClick }) => {
  return (
    <button
      onClick={onClick}
      className="quick-action-card bg-gradient-to-br from-slate-700 to-slate-900 hover:from-blue-600 hover:to-blue-800 transition-all duration-300 rounded-xl p-4 border-2 border-blue-500 hover:border-blue-300 shadow-lg hover:shadow-2xl transform hover:scale-105 text-white font-semibold text-center"
    >
      <span className="text-lg">{label}</span>
    </button>
  );
};

export default QuickActionCard;
