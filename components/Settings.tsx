import React, { useState } from 'react';
import { User, Fee, Role } from '../types';

interface SettingsProps {
  user: User;
  currentTheme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  fontSize: 'Small' | 'Medium' | 'Large';
  setFontSize: (size: 'Small' | 'Medium' | 'Large') => void;
  fees: Fee[];
  onPayFee: (fee: Fee) => void;
}

export default function Settings({ user, currentTheme, setTheme, fontSize, setFontSize, fees, onPayFee }: SettingsProps) {
  const [phone, setPhone] = useState('+1 234 567 890');
  const [tfa, setTfa] = useState(true);
  const [sysNotif, setSysNotif] = useState(true);
  const [emailNotif, setEmailNotif] = useState(true);

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 transition-colors duration-200 animate-[fadeIn_0.3s_ease-out]">
      <h2 className="text-2xl font-bold mb-6 text-gray-800 dark:text-white border-b dark:border-gray-700 pb-4">Account Settings</h2>
      
      {/* Profile Info */}
      <div className="flex items-center mb-8">
        <img src={user.avatar} alt="Profile" className="w-20 h-20 rounded-full mr-6 bg-gray-100 dark:bg-gray-700" />
        <div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white">{user.name}</h3>
          <p className="text-gray-500 dark:text-gray-400">{user.email}</p>
          <p className="text-xs font-mono bg-gray-100 dark:bg-gray-700 dark:text-gray-300 inline-block px-2 py-1 rounded mt-1">{user.role}</p>
        </div>
      </div>

      {/* Financial Status Section - Only visible to Students */}
      {user.role === Role.STUDENT && (
        <section className="mb-8">
          <h4 className="text-lg font-medium text-gray-700 dark:text-gray-300 mb-4 flex items-center">
              <span className="mr-2">💳</span> Financial Information
          </h4>
          <div className="bg-gray-50 dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-x-auto">
              <table className="w-full text-left text-sm min-w-full">
                  <thead className="bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 uppercase font-medium text-xs">
                      <tr>
                          <th className="px-3 sm:px-4 py-3">Description</th>
                          <th className="hidden sm:table-cell px-4 py-3">Due Date</th>
                          <th className="px-3 sm:px-4 py-3 text-right">Amount</th>
                          <th className="px-3 sm:px-4 py-3 text-center">Status</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                      {fees.map(fee => {
                          const isPayable = fee.status !== 'Paid';
                          return (
                              <tr key={fee.id}>
                                  <td className="px-3 sm:px-4 py-3 font-medium text-gray-800 dark:text-gray-200">
                                      {fee.description}
                                      <div className="sm:hidden text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                          Due: {fee.dueDate}
                                      </div>
                                  </td>
                                  <td className="hidden sm:table-cell px-4 py-3 text-gray-500 dark:text-gray-400">{fee.dueDate}</td>
                                  <td className="px-3 sm:px-4 py-3 text-right font-mono text-gray-900 dark:text-gray-200">${fee.amount.toFixed(2)}</td>
                                  <td className="px-3 sm:px-4 py-3 text-center">
                                      <button
                                          onClick={() => isPayable && onPayFee(fee)}
                                          disabled={!isPayable}
                                          className={`px-3 py-1 rounded-full text-xs font-bold transition-transform whitespace-nowrap ${
                                              fee.status === 'Paid' ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 cursor-default' : 
                                              fee.status === 'Overdue' ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300 hover:scale-105 hover:shadow-sm cursor-pointer underline decoration-dotted' : 
                                              'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300 hover:scale-105 hover:shadow-sm cursor-pointer underline decoration-dotted'
                                          }`}
                                          title={isPayable ? "Click to Pay" : "Paid"}
                                      >
                                          {fee.status}
                                      </button>
                                  </td>
                              </tr>
                          );
                      })}
                  </tbody>
              </table>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Security Section */}
        <section>
          <h4 className="text-lg font-medium text-gray-700 dark:text-gray-300 mb-4 flex items-center">
            <span className="mr-2">🔒</span> Security
          </h4>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-400 mb-1">Phone Number</label>
              <input 
                type="text" 
                value={phone} 
                onChange={(e) => setPhone(e.target.value)}
                className="w-full border-gray-300 dark:border-gray-600 border rounded-md px-3 py-2 text-sm focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-400 mb-1">Change Password</label>
              <button className="text-blue-600 dark:text-blue-400 text-sm hover:underline">Update Password</button>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-700 dark:text-gray-300">Two-Factor Authentication</span>
              <button 
                onClick={() => setTfa(!tfa)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${tfa ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-600'}`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${tfa ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>
          </div>
        </section>

        {/* Preferences Section */}
        <section>
          <h4 className="text-lg font-medium text-gray-700 dark:text-gray-300 mb-4 flex items-center">
            <span className="mr-2">⚙️</span> Preferences
          </h4>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-700 dark:text-gray-300">System Notifications</span>
              <button 
                onClick={() => setSysNotif(!sysNotif)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${sysNotif ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-600'}`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${sysNotif ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-700 dark:text-gray-300">Email Notifications</span>
              <button 
                onClick={() => setEmailNotif(!emailNotif)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${emailNotif ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-600'}`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${emailNotif ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-400 mb-1">Theme</label>
              <select 
                value={currentTheme} 
                onChange={(e) => setTheme(e.target.value as 'light' | 'dark')}
                className="w-full border-gray-300 dark:border-gray-600 border rounded-md px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white"
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </div>
             <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-400 mb-1">Font Size</label>
              <select 
                value={fontSize} 
                onChange={(e) => setFontSize(e.target.value as 'Small' | 'Medium' | 'Large')}
                className="w-full border-gray-300 dark:border-gray-600 border rounded-md px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white"
              >
                <option value="Small">Small</option>
                <option value="Medium">Medium</option>
                <option value="Large">Large</option>
              </select>
            </div>
          </div>
        </section>
      </div>

      <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
        <h4 className="text-lg font-medium text-gray-700 dark:text-gray-300 mb-4">Data Management</h4>
        <button 
          onClick={() => alert("Data export started. You will receive an email shortly.")}
          className="bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 font-medium py-2 px-4 rounded-md text-sm flex items-center"
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
          Export Personal Data
        </button>
      </div>
    </div>
  );
}