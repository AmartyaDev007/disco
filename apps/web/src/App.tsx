import { useEffect, useState } from 'react';

export function App() {
  const [apiHealth, setApiHealth] = useState('Loading...');
  useEffect(() => {
    const healthCheck = async () => {
      try {
        const res = await fetch('/api/health');
        if (!res.ok) {
          throw Error;
        }
        setApiHealth('API connection successful');
      } catch {
        setApiHealth('Error connecting to the api');
      }
    };
    void healthCheck();
  }, []);

  return <h1>{apiHealth}</h1>;
}
