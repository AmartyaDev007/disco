import { useEffect, useState, useRef } from 'react';
import { MessageForm } from '@/components/message-form';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/_protectedLayout/')({
  component: App,
});

function App() {
  const [data, setData] = useState<string[]>([]);
  const socket = useRef<WebSocket | null>(null);
  const { user } = Route.useRouteContext();

  useEffect(() => {
    const getData = async () => {
      try {
        const res = await fetch('api/messages');
        if (!res.ok) {
          throw new Error('Error fetching data');
        }
        const data = await res.json();
        setData(data);
      } catch (err) {
        console.error(err);
      }
    };
    void getData();
  }, []);

  useEffect(() => {
    // Create WebSocket connection.
    socket.current = new WebSocket(`ws://localhost:3000/`);

    socket.current.onopen = () => console.log('connection established');
    socket.current.addEventListener('message', (event) => {
      setData((prev) => [...prev, event.data]);
    });
    return () => {
      socket.current?.close();
      socket.current = null;
    };
  }, []);

  return (
    <>
      <div className="flex h-dvh w-full flex-col items-center px-8 py-12">
        <div className="flex h-full w-xl flex-col justify-between gap-2 rounded-2xl bg-neutral-50 p-4">
          <div className="flex flex-col overflow-scroll py-4">
            {data
              ? data.map((msg, i) => <div key={i}>{msg}</div>)
              : 'Loading...'}
          </div>
          {user ? (
            <MessageForm socket={socket} />
          ) : (
            <div>Login to send messages</div>
          )}
        </div>
      </div>
    </>
  );
}
