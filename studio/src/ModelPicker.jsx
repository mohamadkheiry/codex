import React, { useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Zap,
} from "lucide-react";
import "./model-picker.css";
import { t } from "./strings";

const modelName = (model) => model.name.replace(/^(GPT-[\d.]+)-/i, "$1 ");
const effortName = (effort) =>
  t(
    effort === "xhigh"
      ? "Extra High"
      : effort
        ? effort[0].toUpperCase() + effort.slice(1)
        : "Default",
  );
const isMode = (effort) => ["ultra", "persistent"].includes(effort);

function EffortSlider({ levels, level, onChange }) {
  const index = levels.indexOf(level);
  const position = (i) => (100 * i) / (levels.length - 1) + "%";
  return (
    <div className="effort-slider">
      <div className="effort-track" aria-hidden="true">
        <div className="effort-rail">
          <div className="effort-fill" style={{ width: position(index) }} />
          {levels.map((item, i) => (
            <i key={item} style={{ left: position(i) }} />
          ))}
          <div className="effort-thumb" style={{ left: position(index) }} />
        </div>
      </div>
      <input
        type="range"
        min={0}
        max={levels.length - 1}
        step={1}
        value={index}
        aria-label={t("Reasoning effort")}
        aria-valuetext={effortName(level)}
        onChange={(event) => onChange(levels[event.target.valueAsNumber])}
      />
    </div>
  );
}

function Panel({
  active,
  models,
  level,
  fast,
  onFast,
  onEffort,
  onModel,
  onReset,
}) {
  const [choosing, choose] = useState(false);
  const levels = active.efforts.filter((item) => !isMode(item));
  const modes = active.efforts.filter(isMode);
  if (choosing)
    return (
      <div
        className="popup service-panel model-options"
        aria-label={t("Models and modes")}
        role="group"
      >
        <button className="model-back" onClick={() => choose(false)}>
          <ChevronLeft />
          {t("Back")}
        </button>
        {modes.length > 0 && (
          <>
            <h3>{t("Additional modes")}</h3>
            {modes.map((item) => (
              <button
                key={item}
                aria-pressed={level === item}
                onClick={() => {
                  onEffort(item);
                  choose(false);
                }}
              >
                {effortName(item)}
                {level === item && <Check />}
              </button>
            ))}
          </>
        )}
        <h3>{t("Model")}</h3>
        {models.map((model) => (
          <button
            key={model.model}
            aria-pressed={active === model}
            onClick={() => {
              onModel(model);
              choose(false);
            }}
          >
            <span dir="auto">{modelName(model)}</span>
            {active === model && <Check />}
          </button>
        ))}
      </div>
    );
  return (
    <div
      className="popup service-panel"
      role="group"
      aria-label={t("Model settings")}
    >
      <div className="service-header">
        <button
          className="service-speed"
          aria-label={t("Fast mode")}
          aria-pressed={fast}
          disabled={!active.fastTier}
          onClick={onFast}
          title={t(
            !active.fastTier
              ? "Fast mode unavailable for this model"
              : fast
                ? "Switch to standard speed"
                : "Enable Fast mode (increased usage)",
          )}
        >
          <Zap fill={fast ? "currentColor" : "none"} />
        </button>
        <button
          className="service-name"
          aria-label={t("Choose model")}
          onClick={() => choose(true)}
        >
          <strong aria-live="polite">{effortName(level)}</strong>
          <span>
            <span dir="auto">{modelName(active)}</span>
            <ChevronRight />
          </span>
        </button>
        <button
          className="service-reset"
          onClick={onReset}
          aria-label={t("Reset to CLI defaults")}
          title={t("Reset model, effort and speed to CLI defaults")}
        >
          <RotateCcw />
        </button>
      </div>
      {isMode(level) && levels.length ? (
        <button
          className="service-return"
          onClick={() =>
            onEffort(
              levels.includes(active.effort) ? active.effort : levels.at(-1),
            )
          }
        >
          {t("Return to reasoning slider")}
        </button>
      ) : (
        levels.length > 1 && (
          <EffortSlider levels={levels} level={level} onChange={onEffort} />
        )
      )}
    </div>
  );
}

export default function ModelPicker(props) {
  const { active, connected, busy, toggle, open, level, fast } = props;
  const trigger = useRef(null);
  return (
    <div
      className="control"
      onKeyDown={(e) => {
        if (open && e.key === "Escape") trigger.current.focus();
      }}
    >
      <button
        ref={trigger}
        title={t("Model and reasoning")}
        aria-label={t("Model and reasoning")}
        aria-expanded={open}
        className="model"
        disabled={!active || busy}
        onClick={toggle}
      >
        {fast && <Zap className="fast-indicator" aria-label={t("Fast")} />}
        <span dir="auto">
          {active
            ? modelName(active)
            : connected
              ? t("Default model")
              : "Codex"}
        </span>
        {level && <em>{effortName(level)}</em>}
        <ChevronDown />
      </button>
      {active && open && <Panel {...props} />}
    </div>
  );
}
