// Sabit bilgiler: bu site sadece Faruk ve Elif için.
export const COUPLE = {
  start: '2026-12-12',
  people: [
    { id: 'faruk', name: 'Faruk', color: '#3f7fe0', to: "Faruk'a", from: "Faruk'tan", of: "Faruk'un" },
    { id: 'elif', name: 'Elif', color: '#e05d7b', to: "Elif'e", from: "Elif'ten", of: "Elif'in" },
  ],
};
export const PEOPLE = COUPLE.people;
export const person = (id) => PEOPLE.find((p) => p.id === id);
export const other = (id) => PEOPLE.find((p) => p.id !== id);
