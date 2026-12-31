import { useEffect, useRef, useState } from 'react';

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

export default function GoogleSignInButton({
  onCredential,
  onError,
  disabled = false,
}) {
  const buttonContainerRef = useRef(null);
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);
  const [gisReady, setGisReady] = useState(() => Boolean(window.google?.accounts?.id));

  useEffect(() => {
    onCredentialRef.current = onCredential;
    onErrorRef.current = onError;
  }, [onCredential, onError]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    if (window.google?.accounts?.id) {
      setGisReady(true);
      return;
    }

    const interval = setInterval(() => {
      if (window.google?.accounts?.id) {
        setGisReady(true);
        clearInterval(interval);
      }
    }, 200);

    const timeout = setTimeout(() => {
      clearInterval(interval);
    }, 8000);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, []);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !gisReady || !buttonContainerRef.current) return;
    const container = buttonContainerRef.current;

    try {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => {
          if (response?.credential) {
            onCredentialRef.current(response.credential);
          } else if (onErrorRef.current) {
            onErrorRef.current('Google sign-in was cancelled or did not return a credential.');
          }
        },
      });

      container.innerHTML = '';
      window.google.accounts.id.renderButton(container, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        width: container.offsetWidth || 360,
      });
    } catch {
      if (onErrorRef.current) {
        onErrorRef.current('Unable to initialize Google Sign-In.');
      }
    }
  }, [gisReady]);

  if (!GOOGLE_CLIENT_ID) {
    return (
      <p className="text-center text-[12px] text-text-secondary">
        Google Sign-In is not configured (<code>VITE_GOOGLE_CLIENT_ID</code> missing).
      </p>
    );
  }

  return (
    <div className={disabled ? 'pointer-events-none opacity-60' : ''}>
      <div ref={buttonContainerRef} className="flex min-h-[44px] w-full justify-center" />
      {!gisReady && (
        <p className="mt-1 text-center text-[12px] text-text-secondary">
          Loading Google Sign-In...
        </p>
      )}
    </div>
  );
}
