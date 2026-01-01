
import React, { useEffect, useRef } from 'react';
import { GoogleUser } from '../types';

interface Props {
  onLogin: (user: GoogleUser) => void;
}

declare global {
  interface Window {
    google: any;
  }
}

const Login: React.FC<Props> = ({ onLogin }) => {
  const buttonDivRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // 開発環境用の設定: 実際にはGoogle Cloud Consoleで取得したClient IDを使用してください
    // 有効なClient IDがない場合、Google Sign-Inは 401: invalid_client エラーになります。
    // テスト用にゲストログインボタンを使用してください。
    const clientId = import.meta.env.GOOGLE_CLIENT_ID || "";

    if (!clientId) {
      console.warn("Google Client ID is not set. Google Sign-In will not work.");
      // Client IDがない場合は初期化しない、またはエラーを表示する処理などを記述
    }

    const handleCredentialResponse = (response: any) => {
      try {
        // JWTのペイロード（2番目の部分）をデコード
        const base64Url = response.credential.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function (c) {
          return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));

        const payload = JSON.parse(jsonPayload);

        const user: GoogleUser = {
          name: payload.name,
          email: payload.email,
          picture: payload.picture
        };

        onLogin(user);
      } catch (e) {
        console.error("Login Error:", e);
      }
    };

    if (window.google && buttonDivRef.current && clientId) {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: handleCredentialResponse,
        auto_select: false,
      });

      window.google.accounts.id.renderButton(
        buttonDivRef.current,
        { theme: 'outline', size: 'large', width: '300', text: 'signin_with' }
      );
    }
  }, [onLogin]);

  const handleGuestLogin = () => {
    const guestUser: GoogleUser = {
      name: "ゲストユーザー",
      email: "guest@example.com",
      picture: "https://ui-avatars.com/api/?name=Guest+User&background=random"
    };
    onLogin(guestUser);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-10 text-center border border-gray-100 relative overflow-hidden">
        {/* Decorative Background Element */}
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>

        <div className="mb-8 relative inline-block">
          <div className="absolute inset-0 bg-indigo-100 rounded-full animate-ping opacity-75"></div>
          <div className="bg-white p-4 rounded-full shadow-md relative z-10">
            <span className="text-4xl">📈</span>
          </div>
        </div>

        <h1 className="text-3xl font-black text-gray-900 mb-2">AI銘柄分析</h1>
        <p className="text-gray-500 mb-8 font-medium">
          あなたのポートフォリオをAIが診断。<br />
          最適な投資戦略を提案します。
        </p>

        <div className="flex flex-col items-center gap-4">
          <div ref={buttonDivRef} className="min-h-[44px]"></div>

          {!import.meta.env.GOOGLE_CLIENT_ID && (
            <button
              onClick={() => {
                onLogin({
                  name: "Google User (Demo)",
                  email: "demo@gmail.com",
                  picture: "https://lh3.googleusercontent.com/a/default-user=s96-c"
                });
              }}
              className="w-[300px] h-[44px] bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 font-medium rounded-md shadow-sm transition-colors text-sm flex items-center justify-center gap-3"
            >
              <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-5 h-5" alt="Google" />
              <span>Sign in with Google (Demo)</span>
            </button>
          )}

          <div className="relative w-full max-w-[300px] flex items-center py-2">
            <div className="flex-grow border-t border-gray-200"></div>
            <span className="flex-shrink-0 mx-4 text-gray-400 text-xs">または</span>
            <div className="flex-grow border-t border-gray-200"></div>
          </div>

          <button
            onClick={handleGuestLogin}
            className="w-[300px] py-2.5 px-4 bg-gray-800 hover:bg-gray-900 text-white font-medium rounded-md shadow-sm transition-colors text-sm flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            ゲストとして試す
          </button>
        </div>

        {import.meta.env.GOOGLE_CLIENT_ID && (
          <div className="text-[10px] text-gray-400 mt-6 max-w-xs mx-auto leading-relaxed">
            ※ Googleログインを利用するには、有効なClient IDの設定が必要です。<br />
            エラー(401)が出る場合は「ゲストとして試す」をご利用ください。
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="mt-8 text-center">
        <p className="text-xs text-gray-400 font-semibold">Powered by Google Gemini 3.0</p>
      </div>
    </div>
  );
};

export default Login;
