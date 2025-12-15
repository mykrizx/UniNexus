import React from 'react';
import { User } from '../types';

interface LoginProps {
  onLogin: (user: User) => void;
  users: User[]; // Accept live users list from App
  onBlockedLogin: (user: User) => void;
}

export default function Login({ onLogin, users, onBlockedLogin }: LoginProps) {
  
  const handleLoginClick = (user: User) => {
      if (user.isBlocked) {
          onBlockedLogin(user);
          return;
      }
      onLogin(user);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="bg-white p-8 rounded-xl shadow-lg max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-blue-900">UniNexus</h1>
          <p className="text-gray-500 mt-2">University Management Portal</p>
        </div>
        
        <div className="space-y-4">
          <p className="text-sm font-medium text-gray-700 text-center mb-4">Select a role to demo:</p>
          
          {users.map((user) => (
            <button
              key={user.id}
              onClick={() => handleLoginClick(user)}
              className="w-full flex items-center p-4 border border-gray-200 rounded-lg hover:bg-blue-50 hover:border-blue-300 transition-all group"
            >
              <div className="relative">
                <img src={user.avatar} alt={user.role} className={`w-10 h-10 rounded-full mr-4 bg-gray-200 ${user.isBlocked ? 'grayscale opacity-70' : ''}`} />
                {user.isBlocked && (
                    <div className="absolute -top-1 -right-0 bg-red-600 rounded-full p-1 border-2 border-white">
                        <svg className="w-2 h-2 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </div>
                )}
              </div>
              <div className="text-left">
                <div className={`font-semibold group-hover:text-blue-700 ${user.isBlocked ? 'text-gray-400' : 'text-gray-900'}`}>
                    {user.name}
                    {user.isBlocked && <span className="ml-2 text-xs text-red-500 font-bold">(BLOCKED)</span>}
                </div>
                <div className="text-xs text-gray-500 uppercase tracking-wide">{user.role}</div>
              </div>
              <div className="ml-auto text-gray-400 group-hover:text-blue-500">→</div>
            </button>
          ))}
        </div>

        <div className="mt-8 text-center text-xs text-gray-400">
          Secure Login • 2FA Enabled • v1.0.0
        </div>
      </div>
    </div>
  );
}