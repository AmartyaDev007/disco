import { useState, type RefObject, type SubmitEvent } from 'react';

type MessageFormProps = {
  socket: RefObject<WebSocket | null>;
};

export function MessageForm({ socket }: MessageFormProps) {
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (input.length === 0) {
      setError("input can't be empty");
      return;
    }
    socket.current?.send(input);
    setInput('');
  };
  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-4">
      <div className="h-full flex-1">
        <input
          type="text"
          onChange={(e) => {
            setError('');
            setInput(e.target.value);
          }}
          value={input}
          className="h-full w-full"
        />
        {<div className="text-red-500">{error}</div>}
      </div>

      <button type="submit">Submit</button>
    </form>
  );
}
