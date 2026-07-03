import { getStore } from "@netlify/blobs";

const STORE_NAME = "shared-swear-jar";
const DATA_KEY = "jar-data";
const MAX_NAME_LENGTH = 40;
const MAX_REASON_LENGTH = 120;
const MAX_FINE_AMOUNT = 1000;

const headers = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store"
};

const emptyJar = () => ({
  people: [],
  fines: [],
  updatedAt: new Date().toISOString()
});

function response(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers });
}

function makeId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function sanitizeText(value, maxLength) {
  return String(value || "").trim().replace(/\s+/g, " ").slice(0, maxLength);
}

async function getJar(store) {
  const data = await store.get(DATA_KEY, { type: "json", consistency: "strong" });
  if (!data || !Array.isArray(data.people) || !Array.isArray(data.fines)) {
    return emptyJar();
  }

  return {
    people: data.people,
    fines: data.fines,
    updatedAt: data.updatedAt || new Date().toISOString()
  };
}

async function saveJar(store, jar) {
  jar.updatedAt = new Date().toISOString();
  await store.setJSON(DATA_KEY, jar);
  return jar;
}

function totalsByPerson(jar) {
  const totals = {};
  for (const person of jar.people) {
    totals[person.id] = 0;
  }

  for (const fine of jar.fines) {
    totals[fine.personId] = (totals[fine.personId] || 0) + Number(fine.amount || 0);
  }

  return totals;
}

async function handlePost(request, store) {
  let body;
  try {
    body = await request.json();
  } catch {
    return response({ error: "Invalid JSON body." }, 400);
  }

  const action = body.action;
  const jar = await getJar(store);

  if (action === "addPerson") {
    const name = sanitizeText(body.name, MAX_NAME_LENGTH);

    if (!name) {
      return response({ error: "Please enter a name." }, 400);
    }

    const exists = jar.people.some(
      (person) => person.name.toLowerCase() === name.toLowerCase()
    );

    if (exists) {
      return response({ error: "That person is already in the jar." }, 409);
    }

    jar.people.push({
      id: makeId("person"),
      name,
      createdAt: new Date().toISOString()
    });

    return response(await saveJar(store, jar));
  }

  if (action === "deletePerson") {
    const personId = sanitizeText(body.personId, 80);
    const hasFines = jar.fines.some((fine) => fine.personId === personId);

    if (hasFines) {
      return response({ error: "This person has fines. Remove their fines first." }, 400);
    }

    jar.people = jar.people.filter((person) => person.id !== personId);
    return response(await saveJar(store, jar));
  }

  if (action === "addFine") {
    const personId = sanitizeText(body.personId, 80);
    const person = jar.people.find((p) => p.id === personId);
    const amount = Number(body.amount);
    const reason = sanitizeText(body.reason || "Swearing", MAX_REASON_LENGTH) || "Swearing";

    if (!person) {
      return response({ error: "Please select a valid person." }, 400);
    }

    if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_FINE_AMOUNT) {
      return response({ error: "Please enter a valid fine amount." }, 400);
    }

    jar.fines.unshift({
      id: makeId("fine"),
      personId,
      personName: person.name,
      amount: Math.round(amount * 100) / 100,
      reason,
      createdAt: new Date().toISOString()
    });

    return response(await saveJar(store, jar));
  }

  if (action === "deleteFine") {
    const fineId = sanitizeText(body.fineId, 80);
    jar.fines = jar.fines.filter((fine) => fine.id !== fineId);
    return response(await saveJar(store, jar));
  }

  if (action === "resetJar") {
    return response(await saveJar(store, emptyJar()));
  }

  return response({ error: "Unknown action." }, 400);
}

export default async (request) => {
  try {
    const store = getStore({ name: STORE_NAME, consistency: "strong" });

    if (request.method === "GET") {
      const jar = await getJar(store);
      return response({ ...jar, totals: totalsByPerson(jar) });
    }

    if (request.method === "POST") {
      const jar = await handlePost(request, store);
      return jar;
    }

    return response({ error: "Method not allowed." }, 405);
  } catch (error) {
    console.error(error);
    return response({ error: "Server error. Check Netlify function logs." }, 500);
  }
};

export const config = {
  path: "/api/jar"
};
