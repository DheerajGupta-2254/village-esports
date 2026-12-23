import { ActionForm } from "./action-form";
import { Field } from "./fields";
import {
  tournamentAction,
  roomAction,
  resultAction,
  statusAction,
  paymentStatusAction,
  rosterAction,
} from "@/app/actions";
import { editDate } from "@/lib/format";
import {
  feeInputValue,
  MAX_ENTRY_FEE_PAISE,
  PAYMENT_STATUSES,
} from "@/lib/fees";
import type { Tournament, Registration, Result, Room } from "@/lib/types";
export function TournamentForm({ tournament: t }: { tournament?: Tournament }) {
  return (
    <ActionForm
      action={tournamentAction.bind(null, t?.id || null)}
      label={t ? "Save tournament" : "Create tournament"}
      className="stack"
    >
      <Field
        name="title"
        label="Tournament name"
        defaultValue={t?.title}
        required
        minLength={3}
        maxLength={100}
      />
      <div className="form-grid">
        <label className="field">
          <span>Mode</span>
          <select name="category" defaultValue={t?.category || "solo"}>
            {["solo", "duo", "squad"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Status</span>
          <select name="status" defaultValue={t?.status || "upcoming"}>
            {["upcoming", "live", "completed", "draft"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="field">
        <span>Description</span>
        <textarea
          name="description"
          defaultValue={t?.description}
          required
          minLength={10}
          maxLength={2000}
        />
      </label>
      <div className="form-grid">
        <Field
          name="starts_at"
          label="Start time (IST)"
          type="datetime-local"
          defaultValue={t ? editDate(t.starts_at) : undefined}
          required
        />
        <Field
          name="map"
          label="Map"
          defaultValue={t?.map || "Bermuda"}
          required
        />
      </div>
      <div className="form-grid">
        <Field
          name="entry_fee_rupees"
          label="Entry fee (₹ per entry)"
          type="number"
          min={0}
          max={MAX_ENTRY_FEE_PAISE / 100}
          step="0.01"
          defaultValue={feeInputValue(t?.entry_fee_paise ?? 0)}
          required
        />
        <Field
          name="max_slots"
          label="Maximum entries"
          type="number"
          min={2}
          max={100}
          defaultValue={t?.max_slots || 48}
          required
        />
        <Field
          name="prize"
          label="Non-cash prize / recognition"
          defaultValue={t?.prize || "Champion title"}
          required
        />
      </div>
    </ActionForm>
  );
}
export function RoomForm({ id, room }: { id: string; room?: Room }) {
  return (
    <ActionForm
      action={roomAction.bind(null, id)}
      label="Publish room"
      className="stack"
    >
      <Field
        name="room_id"
        label="Room ID"
        defaultValue={room?.room_id}
        required
      />
      <Field
        name="password"
        label="Room password"
        defaultValue={room?.password}
        required
      />
    </ActionForm>
  );
}
export function RegistrationControls({
  r,
  result,
}: {
  r: Registration;
  result?: Result;
}) {
  return (
    <div className="stack">
      <div className="row">
        {r.status === "pending" && (
          <>
            <ActionForm
              action={statusAction.bind(null, r.id, "approved")}
              label="Approve"
            />
            <ActionForm
              action={statusAction.bind(null, r.id, "rejected")}
              label="Reject"
              confirm="Reject this registration?"
            />
          </>
        )}
        {r.status === "approved" && (
          <ActionForm
            action={statusAction.bind(null, r.id, "rejected")}
            label="Reject"
            confirm="Reject this registration and remove its result?"
          />
        )}
      </div>
      <ActionForm
        action={paymentStatusAction.bind(null, r.id)}
        label="Update payment status"
        className="payment-form"
      >
        <label className="field">
          <span>Manual payment status</span>
          <select name="payment_status" defaultValue={r.payment_status}>
            {PAYMENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
        </label>
      </ActionForm>
      {r.status === "approved" && (
        <ActionForm
          action={resultAction.bind(null, r.id)}
          label="Publish score / ranking"
          className="stack"
        >
          <div className="form-grid">
            <Field
              name="place"
              label="Rank"
              type="number"
              min={1}
              max={100}
              defaultValue={result?.place}
              required
            />
            <Field
              name="kills"
              label="Kills"
              type="number"
              min={0}
              defaultValue={result?.kills || 0}
              required
            />
            <Field
              name="points"
              label="Points"
              type="number"
              min={0}
              defaultValue={result?.points || 0}
              required
            />
          </div>
        </ActionForm>
      )}
    </div>
  );
}

export function RosterForm({ r }: { r: Registration }) {
  if (r.status === "rejected") return null;
  return (
    <details className="admin-details">
      <summary>Edit team roster</summary>
      <ActionForm
        action={rosterAction.bind(null, r.id)}
        label="Save roster"
        className="stack"
      >
        {r.members.length > 1 && (
          <Field
            label="Team name"
            name="team_name"
            defaultValue={r.team_name}
            required
          />
        )}
        {r.members.map((player, i) => (
          <fieldset className="player-fields" key={i}>
            <legend>{i === 0 ? "Captain / player" : "Teammate " + i}</legend>
            <Field
              label="Player name"
              name={"name" + i}
              defaultValue={player.name}
              required
            />
            <Field
              label="Mobile number"
              name={"mobile" + i}
              defaultValue={player.mobile}
              required
            />
            <Field
              label="Free Fire UID"
              name={"uid" + i}
              defaultValue={player.uid}
              required
            />
            <Field
              label="In-game name"
              name={"ign" + i}
              defaultValue={player.ign}
              required
            />
          </fieldset>
        ))}
      </ActionForm>
    </details>
  );
}
