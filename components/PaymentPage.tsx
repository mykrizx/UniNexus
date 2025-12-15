import React, { useState } from 'react';
import { Fee } from '../types';

interface PaymentPageProps {
  fee: Fee;
  onSuccess: () => void;
  onCancel: () => void;
}

type PaymentMethod = 'card' | 'ewallet' | 'qr';
type EWalletProvider = 'tng' | 'grab';

export default function PaymentPage({ fee, onSuccess, onCancel }: PaymentPageProps) {
  const [method, setMethod] = useState<PaymentMethod>('card');
  const [ewalletProvider, setEwalletProvider] = useState<EWalletProvider>('tng');
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Card Form State
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    processPayment();
  };

  const processPayment = () => {
    setIsProcessing(true);
    // Simulate API call
    setTimeout(() => {
      setIsProcessing(false);
      onSuccess();
    }, 2000);
  };

  const renderPaymentMethodContent = () => {
    switch (method) {
      case 'card':
        return (
          <form onSubmit={handleSubmit} className="space-y-4 animate-[fadeIn_0.3s_ease-out]">
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide mb-1">Cardholder Name</label>
              <input 
                type="text" 
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border-gray-300 dark:border-gray-600 border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 dark:text-white"
                placeholder="John Doe"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide mb-1">Card Number</label>
              <div className="relative">
                <input 
                  type="text" 
                  required
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim())}
                  maxLength={19}
                  className="w-full border-gray-300 dark:border-gray-600 border rounded-lg px-4 py-2 pl-10 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 dark:text-white"
                  placeholder="0000 0000 0000 0000"
                />
                <svg className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"></path></svg>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide mb-1">Expiry Date</label>
                <input 
                  type="text" 
                  required
                  value={expiry}
                  onChange={(e) => setExpiry(e.target.value.replace(/\D/g, '').replace(/(.{2})/, '$1/').slice(0, 5))}
                  className="w-full border-gray-300 dark:border-gray-600 border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 dark:text-white"
                  placeholder="MM/YY"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide mb-1">CVC</label>
                <input 
                  type="text" 
                  required
                  value={cvc}
                  onChange={(e) => setCvc(e.target.value.replace(/\D/g, '').slice(0, 3))}
                  className="w-full border-gray-300 dark:border-gray-600 border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 dark:text-white"
                  placeholder="123"
                />
              </div>
            </div>
          </form>
        );

      case 'ewallet':
        const isTnG = ewalletProvider === 'tng';
        return (
          <div className="space-y-6 animate-[fadeIn_0.3s_ease-out]">
             {/* E-Wallet Selection */}
             <div className="grid grid-cols-2 gap-3">
                 <button 
                    onClick={() => setEwalletProvider('tng')}
                    className={`p-3 rounded-lg border flex items-center justify-center space-x-2 transition-all ${ewalletProvider === 'tng' ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/30 ring-1 ring-blue-600' : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                 >
                    <div className="w-6 h-6 bg-blue-700 rounded text-white text-[8px] flex items-center justify-center font-bold">TnG</div>
                    <span className={`text-sm font-medium ${ewalletProvider === 'tng' ? 'text-blue-700 dark:text-blue-300' : 'text-gray-600 dark:text-gray-400'}`}>Touch 'n Go</span>
                 </button>
                 <button 
                    onClick={() => setEwalletProvider('grab')}
                    className={`p-3 rounded-lg border flex items-center justify-center space-x-2 transition-all ${ewalletProvider === 'grab' ? 'border-green-600 bg-green-50 dark:bg-green-900/30 ring-1 ring-green-600' : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                 >
                    <div className="w-6 h-6 bg-green-500 rounded text-white text-[8px] flex items-center justify-center font-bold">G</div>
                    <span className={`text-sm font-medium ${ewalletProvider === 'grab' ? 'text-green-700 dark:text-green-300' : 'text-gray-600 dark:text-gray-400'}`}>GrabPay</span>
                 </button>
             </div>

             {/* Provider Display */}
             <div className="flex flex-col items-center justify-center py-4 bg-gray-50 dark:bg-gray-700/30 rounded-lg border border-gray-100 dark:border-gray-700">
                <div className={`w-20 h-20 rounded-2xl flex items-center justify-center shadow-sm mb-3 ${isTnG ? 'bg-blue-700' : 'bg-green-500'}`}>
                    <span className="text-white font-bold text-xl">{isTnG ? 'TnG' : 'Grab'}</span>
                </div>
                <div className="text-center px-4">
                    <p className="text-gray-800 dark:text-white font-medium mb-1">Pay with {isTnG ? "Touch 'n Go eWallet" : "GrabPay"}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">You will be redirected to the app to complete your payment.</p>
                </div>
             </div>
          </div>
        );

      case 'qr':
        return (
          <div className="flex flex-col items-center justify-center space-y-6 py-4 animate-[fadeIn_0.3s_ease-out]">
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=Payment_${fee.id}_${fee.amount}`} 
                    alt="Payment QR" 
                    className="w-48 h-48"
                  />
              </div>
              <div className="text-center">
                  <p className="text-gray-800 dark:text-white font-bold mb-1">DuitNow QR</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Scan with any supported banking app or e-wallet</p>
              </div>
          </div>
        );
    }
  };

  return (
    <div className="max-w-md mx-auto mt-6 p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 animate-[fadeIn_0.3s_ease-out]">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Checkout</h2>
      </div>

      <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg mb-6 border border-blue-100 dark:border-blue-800 flex justify-between items-center">
        <div>
            <p className="text-xs text-blue-600 dark:text-blue-300 uppercase font-bold tracking-wider">Total Amount</p>
            <p className="text-xl font-bold text-blue-900 dark:text-blue-100">${fee.amount.toFixed(2)}</p>
        </div>
        <div className="text-right">
             <p className="text-xs text-gray-500 dark:text-gray-400">{fee.description}</p>
        </div>
      </div>

      {/* Payment Methods Grid */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <button 
            onClick={() => setMethod('card')}
            className={`flex flex-col items-center justify-center p-3 rounded-lg border transition-all ${method === 'card' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 ring-1 ring-blue-500' : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400'}`}
        >
            <svg className="w-6 h-6 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"></path></svg>
            <span className="text-[10px] font-medium">Card</span>
        </button>
        <button 
            onClick={() => setMethod('ewallet')}
            className={`flex flex-col items-center justify-center p-3 rounded-lg border transition-all ${method === 'ewallet' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 ring-1 ring-blue-500' : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400'}`}
        >
            <svg className="w-6 h-6 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"></path></svg>
            <span className="text-[10px] font-medium">E-Wallet</span>
        </button>
        <button 
            onClick={() => setMethod('qr')}
            className={`flex flex-col items-center justify-center p-3 rounded-lg border transition-all ${method === 'qr' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 ring-1 ring-blue-500' : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400'}`}
        >
            <svg className="w-6 h-6 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"></path></svg>
            <span className="text-[10px] font-medium">QR Pay</span>
        </button>
      </div>

      {renderPaymentMethodContent()}

      <div className="pt-6 flex gap-3 border-t border-gray-100 dark:border-gray-700 mt-6">
          <button 
              type="button" 
              onClick={onCancel}
              disabled={isProcessing}
              className="flex-1 px-4 py-3 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-xl font-medium transition-colors"
          >
              Cancel
          </button>
          
          {/* Main Action Button */}
          {method === 'card' ? (
              <button 
                  onClick={() => processPayment()}
                  disabled={isProcessing || !name || !cardNumber || !expiry || !cvc}
                  className="flex-[2] px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl font-bold shadow-md transition-colors flex justify-center items-center"
              >
                  {isProcessing ? 'Processing...' : `Pay Now`}
              </button>
          ) : method === 'qr' ? (
               <button 
                  onClick={() => processPayment()}
                  disabled={isProcessing}
                  className="flex-[2] px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-md transition-colors flex justify-center items-center"
              >
                  {isProcessing ? 'Verifying...' : `I have paid`}
              </button>
          ) : (
               <button 
                  onClick={() => processPayment()}
                  disabled={isProcessing}
                  className={`flex-[2] px-4 py-3 text-white rounded-xl font-bold shadow-md transition-colors flex justify-center items-center ${
                      ewalletProvider === 'tng' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-green-600 hover:bg-green-700'
                  }`}
              >
                  {isProcessing ? 'Redirecting...' : `Proceed to ${ewalletProvider === 'tng' ? 'Touch \'n Go' : 'Grab'}`}
              </button>
          )}
      </div>
    </div>
  );
}