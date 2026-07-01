export function UserMessage({ content }) {
  return (
    <div className="flex justify-end px-4 py-1">
      <div className="max-w-[70%] bg-blue-600 text-white rounded-2xl rounded-br-sm px-4 py-3 text-sm leading-relaxed shadow-sm">
        {content}
      </div>
    </div>
  );
}
