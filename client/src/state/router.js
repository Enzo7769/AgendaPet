import { createSignal } from "solid-js";

const PET_ROUTE_PATTERN = /^perro-([a-z0-9]+)(?:-([a-z]+))?$/;

function readRoute() {
  const hash = location.hash.slice(1);
  const petMatch = PET_ROUTE_PATTERN.exec(hash);
  if (petMatch) return { page: "pet", petId: petMatch[1], section: petMatch[2] ?? null };
  return { page: ["agenda", "cuenta"].includes(hash) ? hash : "inicio" };
}

const [route, setRoute] = createSignal(readRoute());
export { route };

window.addEventListener("hashchange", () => {
  setRoute(readRoute());
  window.scrollTo(0, 0);
});

export const getPetLink = (petId, section) => `#perro-${petId}${section ? `-${section}` : ""}`;
export const navigate = (link) => { location.hash = link; };
