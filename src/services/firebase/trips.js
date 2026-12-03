import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { cleanTrip } from "../schemas/trip.js";
import { db, requireFirebase, toMillis } from "./app.js";

// Trip schema: see services/schemas/trip.js
const fromDoc = (snap) => {
  const data = snap.data();
  return { id: snap.id, ...data, createdAt: toMillis(data.createdAt), updatedAt: toMillis(data.updatedAt) };
};

export class TripNotFoundError extends Error {
  constructor() {
    super("Trip not found or not shared with you");
    this.name = "TripNotFoundError";
  }
}

// every trip where the user is a member (organizer, companion or viewer), realtime
export function subscribeTrips(uid, onChange, onError) {
  requireFirebase();
  const q = query(collection(db, "trips"), where("memberUids", "array-contains", uid));
  return onSnapshot(
    q,
    (snap) => onChange(snap.docs.map(fromDoc).sort((a, b) => a.startDate.localeCompare(b.startDate))),
    onError,
  );
}

export async function createTrip(user, values) {
  requireFirebase();
  const ref = await addDoc(collection(db, "trips"), {
    ...cleanTrip(values),
    ownerUid: user.uid,
    ownerName: user.displayName,
    members: { [user.uid]: { role: "organizer", name: user.displayName } },
    memberUids: [user.uid],
    legs: [],
    spent: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateTrip(tripId, values) {
  requireFirebase();
  await updateDoc(doc(db, "trips", tripId), { ...cleanTrip(values), updatedAt: serverTimestamp() });
}

// only the dates (drag & drop in the calendar)
export async function moveTrip(tripId, startDate, endDate) {
  requireFirebase();
  await updateDoc(doc(db, "trips", tripId), { startDate, endDate, updatedAt: serverTimestamp() });
}

export async function deleteTrip(tripId) {
  requireFirebase();
  await deleteDoc(doc(db, "trips", tripId));
}

// ---------- members & invites ----------
// invites/{code} — an unguessable code that lets a signed-in person join a trip with a role.
const randomCode = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 16);

export async function createInvite(trip, role, user) {
  requireFirebase();
  const code = randomCode();
  await setDoc(doc(db, "invites", code), { tripId: trip.id, tripTitle: trip.title, role, createdBy: user.uid, createdAt: serverTimestamp() });
  return code;
}

export async function getInvite(code) {
  requireFirebase();
  const snap = await getDoc(doc(db, "invites", code));
  if (!snap.exists()) throw new TripNotFoundError();
  return { code, ...snap.data() };
}

export async function joinTrip(code, user) {
  requireFirebase();
  const invite = await getInvite(code);
  // A new member cannot read the trip yet, so the update does not depend on its current data:
  // arrayUnion adds the uid, and the security rules check that the invite exists and gives this role.
  await updateDoc(doc(db, "trips", invite.tripId), {
    [`members.${user.uid}`]: { role: invite.role, name: user.displayName },
    memberUids: arrayUnion(user.uid),
    joinCode: code,
    updatedAt: serverTimestamp(),
  });
  return invite.tripId;
}

export async function changeMemberRole(tripId, uid, member, role) {
  requireFirebase();
  await updateDoc(doc(db, "trips", tripId), { [`members.${uid}`]: { ...member, role }, updatedAt: serverTimestamp() });
}

export async function removeMember(trip, uid) {
  requireFirebase();
  const members = { ...trip.members };
  delete members[uid];
  await updateDoc(doc(db, "trips", trip.id), {
    members,
    memberUids: trip.memberUids.filter((id) => id !== uid),
    updatedAt: serverTimestamp(),
  });
}

// ---------- proposals: companions suggest changes, the organizer accepts or rejects ----------
/**
 * trips/{tripId}/proposals/{id}
 *   authorUid, authorName, changes: { startDate?, endDate?, title?, note? }, message, status: pending|accepted|rejected, createdAt
 */
export function subscribeProposals(tripId, onChange, onError) {
  requireFirebase();
  const q = query(collection(db, "trips", tripId, "proposals"), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snap) => onChange(snap.docs.map(fromDoc)), onError);
}

export async function proposeChange(tripId, user, changes, message) {
  requireFirebase();
  await addDoc(collection(db, "trips", tripId, "proposals"), {
    authorUid: user.uid,
    authorName: user.displayName,
    changes,
    message: String(message ?? "").trim().slice(0, 300),
    status: "pending",
    createdAt: serverTimestamp(),
  });
}

export async function resolveProposal(trip, proposal, accept) {
  requireFirebase();
  const batch = writeBatch(db);
  batch.update(doc(db, "trips", trip.id, "proposals", proposal.id), { status: accept ? "accepted" : "rejected" });
  if (accept) batch.update(doc(db, "trips", trip.id), { ...proposal.changes, updatedAt: serverTimestamp() });
  await batch.commit();
}
