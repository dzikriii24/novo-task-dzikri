'use client';

import { useEffect, useState } from 'react';
import { Navigation } from '@/components/Navigation';
interface Metadata {
  image?: string;
  name?: string;
  description?: string;
  [key: string]: string | undefined;
}

interface TokenData {
  address: string;
  name: string;
  symbol: string;
  uri: string;
  mint: string;
  logo?: string;
  metadata?: Metadata;
  timestamp: string;
}



export default function CosmoPage() {
  const [tokens, setTokens] = useState<TokenData[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const connectWebSocket = () => {
      try {
        const ws = new WebSocket('wss://d0e6e0d40a31.ngrok-free.app/connect');

        ws.onopen = () => {
          console.log('WebSocket connected');
          setIsConnected(true);
          setError(null);
        };

        ws.onmessage = (event) => {
          // bikin async function di dalam
          const handleMessage = async () => {
            try {
              const data = JSON.parse(event.data) as {
                name: string;
                symbol: string;
                uri: string;
                mint: string;
              };
              const token: TokenData = {
                address: data.mint,
                name: data.name,
                symbol: data.symbol,
                uri: data.uri,
                mint: data.mint,
                timestamp: new Date().toISOString(),
              };

              // fetch metadata dari URI
              try {
                const res = await fetch(token.uri);
                if (res.ok) {
                  const metadata = await res.json();
                  token.metadata = metadata;
                  token.logo = metadata.image || undefined;
                }
              } catch (err) {
                console.error("Error fetching token metadata:", err);
              }

              // update state, keep last 50 tokens
              setTokens(prev => [token, ...prev.slice(0, 49)]);
            } catch (parseError) {
              console.error('Error parsing WebSocket message:', parseError);
            }
          };

          handleMessage(); // panggil async function
        };

        ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          setError('WebSocket connection error');
          setIsConnected(false);
        };

        ws.onclose = () => {
          console.log('WebSocket disconnected');
          setIsConnected(false);
          // reconnect after 5 seconds
          setTimeout(connectWebSocket, 5000);
        };

        return ws;
      } catch (error) {
        console.error('Error creating WebSocket:', error);
        setError('Failed to create WebSocket connection');
        setIsConnected(false);
        return null;
      }
    };

    const ws = connectWebSocket();

    return () => {
      if (ws) ws.close();
    };
  }, []);


  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />

      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Cosmo - Live Token Feed</h1>
          <p className="text-gray-600">
            Real-time feed of new Solana tokens being created
          </p>

          {/* Connection Status */}
          <div className="mt-4 flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
            <span className={`text-sm ${isConnected ? 'text-green-600' : 'text-red-600'}`}>
              {isConnected ? 'Connected to WebSocket' : 'Disconnected'}
            </span>
          </div>

          {error && (
            <div className="mt-2 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}
        </div>

        {/* Token Feed */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-2">
          {tokens.length === 0 ? (
            <div className="text-center py-12 col-span-full">
              <div className="text-gray-400 text-lg">
                {isConnected ? 'Waiting for new tokens...' : 'Connecting to WebSocket...'}
              </div>
            </div>
          ) : (
            tokens.map((token, index) => (
              <a
                key={`${token.address}-${index}`}
                href="#"
                className="block rounded-md border border-gray-200 p-4 shadow-sm hover:shadow-md sm:p-6 transition"
              >
                <div className="sm:flex sm:justify-between sm:gap-4 lg:gap-6">
                  <div className="sm:order-last sm:shrink-0">
                    {token.logo && (
                      <img
                        alt={token.name}
                        src={token.logo}
                        className="size-16 rounded-full object-cover sm:size-[72px]"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                        }}
                      />
                    )}
                  </div>

                  <div className="mt-4 sm:mt-0">
                    <h3 className="text-lg font-medium text-pretty text-gray-900">
                      {token.name}
                    </h3>

                    <p className="mt-1 text-sm text-gray-700">{token.symbol}</p>

                    <p className="mt-4 w-80 text-sm text-pretty text-gray-700 break-words">
                      {token.mint}
                    </p>
                  </div>
                </div>

                <dl className="mt-6 flex gap-4 lg:gap-6">
                  <div className="flex items-center gap-2">
                    <dt className="text-gray-700">
                      <span className="sr-only"> Timestamp </span>
                      🕒
                    </dt>
                    <dd className="text-xs text-gray-700">{token.timestamp}</dd>
                  </div>

                  {token.metadata?.description && (
                    <div className="flex items-center gap-2">
                      <dt className="text-gray-700">
                        <span className="sr-only"> Description </span>
                        📜
                      </dt>
                      <dd className="text-xs text-gray-700 line-clamp-1">
                        {token.metadata.description}
                      </dd>
                    </div>
                  )}
                </dl>
              </a>
            ))
          )}
        </div>

      </main>
    </div>
  );
}
