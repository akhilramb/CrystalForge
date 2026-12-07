import { useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { api, fmt, ions, systems, ionLabel } from "../services/api";
import {
  Heading,
  State,
  Metric,
  Economics,
  Exports,
  MaterialCard,
} from "../components/UI";
import { AnimatedNumber } from "../components/AnimatedNumber";
import { useInView } from "../hooks/useInView";

import type { PredictionInput, PredictionResponse } from "../services/contracts";

export function PredictionResult({ result: r }: { result: PredictionResponse }) {
  const entrance = useInView<HTMLElement>();
  return (
    <div className="result-content">
      <section className="voltage-result" ref={entrance.ref} data-reveal={entrance.visible}>
        <div>
          <span className="eyebrow">MODEL-PREDICTED ELECTRODE VOLTAGE</span>
          <h2>
            <AnimatedNumber value={r.predicted_voltage} /> <small>V</small>
          </h2>
          {r.interval ? <p>
            90% marginal prediction interval
            <br />
            <b>
              {fmt(r.interval?.[0])} – {fmt(r.interval?.[1])} V
            </b>
          </p> : <p>No validated prediction interval available.</p>}
        </div>
        <div className="result-identity">
          <span className="pill">{r.working_ion}-ion</span>
          <h3>{r.formula}</h3>
          <p>
            {r.crystal_system || "Structure unspecified"}
            {r.space_group_number ? " · SG " + r.space_group_number : ""}
          </p>
          <small>{r.model_version}</small>
        </div>
      </section>
      <section className="panel" aria-label="Prediction evidence">
        <h3>Prediction evidence</h3>
        <p>
          Model version: {r.model_version ?? "Unavailable"}. The interval
          estimates coverage across comparable records. CrystalForge
          does not assign a reliability rating to an individual chemistry.
        </p>
        <Link className="text-link" to="/model#framework-benchmark">
          View the unseen-framework benchmark
        </Link>
      </section>
      {r.warnings?.map((w: string) => (
        <p key={w} className="notice">
          {w}
        </p>
      ))}
      <Exports id={r.id} history={r.history_id ?? undefined} />
      {r.id && (
        <Link className="text-link" to={"/materials/" + r.id}>
          Open complete material profile
        </Link>
      )}
      <section className="panel">
        <h3>Composition economics</h3>
        <Economics e={r.economics} />
      </section>
      {(r.similar?.length ?? 0) > 0 && (
        <section>
          <h2>Similar known materials</h2>
          <p className="muted">
            Similarity = 100 / (1 + Euclidean distance) in the standardized
            model feature space. It is not a probability.
          </p>
          {r.similar.map((m) => (
            <div key={m.id}>
              <span className="tag">{m.similarity}% feature similarity</span>
              <MaterialCard m={m} />
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
export default function Predict() {
  const [params] = useSearchParams();
  const systemParam = params.get("system");
  const sgParam = params.get("sg");
  const [form, setForm] = useState<PredictionInput>({
    formula: params.get("formula") || "LiFePO4",
    working_ion: params.get("ion") || "Li",
    crystal_system: systemParam || "Orthorhombic",
    space_group_number: sgParam ? Number(sgParam) : systemParam ? null : 62,
  });
  const [result, setResult] = useState<PredictionResponse | null>(null),
    [previous, setPrevious] = useState<PredictionResponse | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await api<PredictionResponse>("/predict", form);
      if (result) setPrevious(result);
      setResult(r);
    } catch (e) {
      setError(e instanceof TypeError ? "Could not reach CrystalForge. Check your connection and try again." : e instanceof Error ? e.message : "Request failed.");
    } finally {
      setBusy(false);
    }
  }
  function change<K extends keyof PredictionInput>(key: K, value: PredictionInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }
  return (
    <div className="container">
      <Heading
        eyebrow="PREDICT / INVESTIGATE"
        title="Every material has potential."
      >
        Start with a composition. Explore its predicted electrode voltage.
      </Heading>
      <div className="workspace-grid">
        <form className="panel input-panel" onSubmit={submit}>
          <label>
            Material formula
            <input
              required
              value={form.formula}
              onChange={(e) => change("formula", e.target.value)}
              placeholder="LiFePO4"
            />
          </label>
          <label>
            Working ion
            <select
              value={form.working_ion}
              onChange={(e) => change("working_ion", e.target.value)}
            >
              {ions.map((x) => (
                <option key={x} value={x}>{ionLabel(x)}</option>
              ))}
            </select>
          </label>
          <label>
            Crystal system
            <select
              value={form.crystal_system || ""}
              onChange={(e) =>
                change("crystal_system", e.target.value || null)
              }
            >
              <option value="">Unknown</option>
              {systems.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Space group number
            <input
              type="number"
              min="1"
              max="230"
              placeholder="1–230, optional"
              value={form.space_group_number ?? ""}
              onChange={(e) =>
                change(
                  "space_group_number",
                  e.target.value ? Number(e.target.value) : null,
                )
              }
            />
          </label>
          {form.working_ion === "Na" && (
            <p className="notice">
              Sodium has no training records in the current dataset. A sodium
              result is an exploratory extrapolation, not a validated
              sodium-ion prediction.
            </p>
          )}
          <button className="button full" disabled={busy}>
            {busy
              ? "Running prediction…"
              : result
                ? "Run what-if prediction"
                : "Predict voltage"}
          </button>
          <State error={error} />
          <p className="form-foot">
            Formula-derived features. Evaluated regression.
            <br />
            No manually entered descriptors.
          </p>
        </form>
        <div>
          {busy ? (
            <State loading />
          ) : result ? (
            <>
              <PredictionResult result={result} />
              {previous && (
                <section className="panel">
                  <h3>What-if comparison</h3>
                  <div className="two-col">
                    <Metric
                      label={"Original · " + previous.formula}
                      value={previous.predicted_voltage}
                      unit="V"
                    />
                    <Metric
                      label={"Modified · " + result.formula}
                      value={result.predicted_voltage}
                      unit="V"
                    />
                  </div>
                  <p className="muted">
                    Hypothetical changes require independent validation of
                    chemical feasibility.
                  </p>
                </section>
              )}
            </>
          ) : (
            <section className="prediction-empty">
              <div className="empty-symbol">V</div>
              <span className="eyebrow">
                A NEW PERSPECTIVE ON YOUR MATERIAL
              </span>
              <h2>
                From composition
                <br />
                to a clearer direction.
              </h2>
              <p>
                Your voltage prediction, uncertainty interval,
                <br />
                and elemental economics will appear here.
              </p>
              <div className="mini-steps">
                <span>01 · Prepare features</span>
                <span>02 · Predict voltage</span>
                <span>03 · Assess uncertainty</span>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
