
import React from 'react';
import { UserProfile, ExperienceLevel, InvestmentStyle, InvestmentPurpose } from '../types';

interface Props {
  profile: UserProfile;
  onChange: (profile: UserProfile) => void;
}

const ProfileForm: React.FC<Props> = ({ profile, onChange }) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    onChange({ ...profile, [name]: value });
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">年齢</label>
        <input
          type="number"
          name="age"
          value={profile.age}
          onChange={handleChange}
          className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
        />
      </div>
      <div>
        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">年収 (万円)</label>
        <input
          type="number"
          name="income"
          value={profile.income}
          onChange={handleChange}
          className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
        />
      </div>
      <div>
        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">投資歴</label>
        <select
          name="experience"
          value={profile.experience}
          onChange={handleChange}
          className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
        >
          {Object.values(ExperienceLevel).map(v => (
            <option key={v} value={v}>{v}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">スタイル</label>
        <select
          name="style"
          value={profile.style}
          onChange={handleChange}
          className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
        >
          {Object.values(InvestmentStyle).map(v => (
            <option key={v} value={v}>{v}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">投資目的</label>
        <select
          name="purpose"
          value={profile.purpose}
          onChange={handleChange}
          className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
        >
          {Object.values(InvestmentPurpose).map(v => (
            <option key={v} value={v}>{v}</option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default ProfileForm;
