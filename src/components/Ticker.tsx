interface TickerProps {
  items: string[];
}

export function Ticker({ items }: TickerProps) {
  const group = (
    <div className="ticker-group" aria-hidden="true">
      {items.map((item, index) => (
        <span className="ticker-pair" key={`${item}-${index}`}>
          <span className="ticker-item">{item}</span>
          <span className="ticker-star">✦</span>
        </span>
      ))}
    </div>
  );

  return (
    <div className="ticker" role="presentation">
      <div className="ticker-track">
        {group}
        {group}
      </div>
    </div>
  );
}
