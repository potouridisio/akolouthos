interface Props {
  book: string;
  nextLabel: string | null;
  hasPrev: boolean;
  onPrev: () => void;
  onNext: () => void;
}

/** Σταθερή κάτω μπάρα: «Βιβλίο τώρα» και πλοήγηση στα μεταβλητά. */
export function BottomBar({ book, nextLabel, hasPrev, onPrev, onNext }: Props) {
  return (
    <div className="bottombar">
      <div className="book-now">
        Βιβλίο τώρα:{' '}
        <span key={book} className="book-name">
          {book}
        </span>
      </div>
      <div className="nav-buttons">
        <button type="button" className="nav-btn prev" onClick={onPrev} disabled={!hasPrev}>
          ‹ Προηγούμενο
        </button>
        <button type="button" className="nav-btn next" onClick={onNext} disabled={!nextLabel}>
          <span className="next-title">Επόμενο μεταβλητό ›</span>
          <span className="next-label">{nextLabel ?? 'Τέλος ακολουθίας'}</span>
        </button>
      </div>
    </div>
  );
}
