"use client";
import { THEMES, themeInfo, type SceneSettings, type Theme } from "@/lib/model";
import { Artwork } from "./artwork";
import { Icon } from "./icons";
import { StickyPreview } from "./sticky-preview";
export interface AppearanceValue {
  theme: Theme;
  scene: SceneSettings;
}
export function AppearancePicker({
  value,
  onChange,
  title = "",
}: {
  value: AppearanceValue;
  onChange: (value: AppearanceValue) => void;
  title?: string;
}) {
  function scene(change: Partial<SceneSettings>) {
    onChange({ ...value, scene: { ...value.scene, ...change } });
  }
  const groups = [
    {
      title: "Gjenstander",
      options: [
        ["santa", "Julenisse"],
        ["snowman", "Snømann"],
        ["reindeer", "Reinsdyr"],
        ["angels", "Engler i himmelen"],
        ["penguin", "Pingvin"],
        ["fox", "Rev"],
        ["gingerbreadMan", "Pepperkakemann"],
        ["christmasTree", "Pyntet juletre"],
        ["trees", "Grantrær"],
        ["lights", "Julelys"],
        ["presents", "Presanger"],
        ["lanterns", "Lykter"],
        ["skis", "Ski og staver"],
      ] as const,
    },
    {
      title: "Animasjoner",
      options: [
        ["snowfall", "Snøfall"],
        ["storm", "Snøstorm"],
        ["wind", "Vinterbris"],
        ["crystals", "Snøkrystaller"],
        ["twinkle", "Blinkende stjerner"],
        ["blinkingLights", "Blinkende julelys"],
        ["smoke", "Røyk fra pipa"],
        ["shootingStars", "Stjerneskudd"],
        ["fireworks", "Fyrverkeri"],
        ["sleigh", "Nissens slede"],
      ] as const,
    },
  ];
  return (
    <div className="appearance-picker">
      <StickyPreview
        label={title || "Forhåndsvisning"}
        mini={
          <>
            <span className="sticky-preview-thumb artwork-thumb">
              <Artwork theme={value.theme} scene={value.scene} />
            </span>
          </>
        }
      >
        <figure className="appearance-preview">
          <Artwork theme={value.theme} scene={value.scene} />
          {title && <figcaption>{title}</figcaption>}
        </figure>
      </StickyPreview>
      <fieldset className="appearance-fieldset">
        <legend>Farger</legend>
        <div className="avatar-color-strip appearance-color-strip" role="group" aria-label="Farge på kalenderen">
          {THEMES.map((theme) => (
            <button
              type="button"
              key={theme}
              title={themeInfo[theme].name}
              aria-label={`Farge på kalenderen: ${themeInfo[theme].name}`}
              className={`avatar-color-choice${value.theme === theme ? " selected" : ""}`}
              aria-pressed={value.theme === theme}
              onClick={() => onChange({ ...value, theme })}
            >
              <span className="avatar-swatch" style={{ background: themeInfo[theme].color }} />
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="appearance-fieldset">
        <legend>Motiv</legend>
        <div className="house-options">
          {(
            [
              ["classic", "Hus"],
              ["townhouse", "Byhus"],
              ["cabin", "Hytte"],
              ["church", "Kirke"],
              ["village", "Juleby"],
              ["gingerbread", "Pepperkakehus"],
              ["gingerbreadVillage", "Pepperkakelandsby"],
              ["mountain", "Fjellhytte"],
              ["igloo", "Iglo"],
              ["market", "Julemarked"],
              ["park", "Vinterpark"],
              ["forest", "Granskog"],
            ] as const
          ).map(([house, label]) => (
            <button
              type="button"
              key={house}
              aria-pressed={value.scene.house === house}
              className={`house-option ${value.scene.house === house ? "selected" : ""}`}
              onClick={() => scene({ house })}
            >
              <Artwork theme={value.theme} scene={{ ...value.scene, house }} />
              <span>
                {label}
                {value.scene.house === house && <Icon name="check" size={14} />}
              </span>
            </button>
          ))}
        </div>
      </fieldset>
      {groups.map((group) => (
        <fieldset key={group.title} className="appearance-fieldset">
          <legend>{group.title}</legend>
          <div className="scene-toggles">
            {group.options.map(([key, label]) => (
              <label className="scene-toggle" key={key}>
                <span>{label}</span>
                <span className="switch-label">
                  <input
                    type="checkbox"
                    aria-label={label}
                    checked={key === "presents" ? value.scene.presents !== false : Boolean(value.scene[key])}
                    onChange={(event) => scene({ [key]: event.target.checked })}
                  />
                  <span className="switch" />
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <fieldset className="appearance-fieldset">
        <legend>Himmel</legend>
        <div className="sky-options">
          {(
            [
              ["stars", "Stjernehimmel"],
              ["milkyway", "Melkeveien"],
              ["moon", "Halvmåne"],
              ["fullmoon", "Fullmåne"],
              ["aurora", "Nordlys"],
              ["dusk", "Skumring"],
              ["cloudy", "Overskyet"],
              ["clear", "Rolig himmel"],
            ] as const
          ).map(([sky, label]) => (
            <button
              type="button"
              key={sky}
              aria-pressed={value.scene.sky === sky}
              className={`sky-option ${value.scene.sky === sky ? "selected" : ""}`}
              onClick={() => scene({ sky })}
            >
              <span className={`sky-swatch sky-${sky}`} aria-hidden="true">
                {sky === "stars" ? (
                  <Icon name="star" size={20} />
                ) : sky === "moon" ? (
                  <span className="moon-swatch" />
                ) : sky === "fullmoon" ? (
                  <span className="fullmoon-swatch" />
                ) : sky === "milkyway" || sky === "aurora" || sky === "dusk" ? (
                  <span className={`${sky}-swatch`} />
                ) : sky === "cloudy" ? (
                  <Icon name="cloud" size={22} />
                ) : (
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 9h16M6 15h12" /></svg>
                )}
              </span>
              <span>{label}</span>
              {value.scene.sky === sky && <Icon name="check" size={14} />}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
