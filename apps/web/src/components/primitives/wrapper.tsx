type ContainerProps = {
  children: React.ReactNode;
};

export function Wrapper({ children }: ContainerProps) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-7">
      {children}
    </div>
  );
}
