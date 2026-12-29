export default function FieldError({ messages }) {
  if (!messages) return null;
  const list = Array.isArray(messages) ? messages : [messages];

  return (
    <div>
      {list.map((msg, idx) => (
        <p key={idx} className="bms-field-error">
          {msg}
        </p>
      ))}
    </div>
  );
}
