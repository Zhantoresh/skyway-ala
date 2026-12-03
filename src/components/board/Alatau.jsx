// The Trans-Ili Alatau ridge south of Almaty, as a flat silhouette behind the board.
export default function Alatau() {
  return (
    <svg className="alatau" viewBox="0 0 1200 220" preserveAspectRatio="none" aria-hidden="true">
      <path
        className="alatau__far"
        d="M0 220V150l70-34 60 22 80-58 52 30 66-64 48 36 40-20 70 52 64-70 58 44 46-18 72 58 60-46 70 40 56-32 64 44 62-38 58 30 64-22 80 46V220z"
      />
      <path className="alatau__near" d="M0 220V182l90-22 70 16 110-36 90 30 120-24 100 22 130-30 110 26 120-20 110 24 150-18V220z" />
    </svg>
  );
}
