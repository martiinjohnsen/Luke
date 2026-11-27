"use client";
import { avatarChoices, avatarLabels, type Avatar } from "@/lib/avatar";
import { AvatarFigure } from "./avatar";
import { Dialog } from "./dialog";
import { Icon } from "./icons";

export function AvatarPicker({value,onChange,onSave,onClose,busy,error}:{value:Avatar;onChange:(value:Avatar)=>void;onSave:()=>void;onClose:()=>void;busy:boolean;error?:string}) {
  const groups=[
    ["character","Figur"], ["sweater","Genser"], ["color","Farge"],
    ["glasses","Briller"], ["hat","Lue og pynt"],
  ] as const;
  const visibleGroups=groups.filter(([key])=>
    (key!=="sweater" || value.character==="santa" || value.character==="elf") &&
    (key!=="glasses" || value.character==="santa")
  );
  return <Dialog title="Rediger avatar" onClose={onClose} wide className="avatar-picker-dialog" footer={<div className="dialog-actions"><button type="button" className="button secondary" onClick={onClose}>Avbryt</button><button type="button" className="button primary" disabled={busy} onClick={onSave}>{busy?"Lagrer …":"Lagre avatar"}<Icon name="check" size={17}/></button></div>}>
    <div className="avatar-picker appearance-picker">
      <figure className="avatar-preview appearance-preview"><AvatarFigure value={value} title="Forhåndsvisning av avataren din"/><figcaption>{avatarLabels.character[value.character]}</figcaption></figure>
      {visibleGroups.map(([key,heading])=><fieldset key={key} className="appearance-fieldset"><legend>{heading}</legend><div className={`avatar-options avatar-options-${key}`}>
        {avatarChoices[key].map(option=><button type="button" key={option} className={`avatar-option${value[key]===option?" selected":""}`} aria-pressed={value[key]===option} onClick={()=>onChange({...value,[key]:option})}>
          {key==="character" && <AvatarFigure value={{...value,character:option as Avatar["character"],glasses:"none",hat:option==="snowman"?"tophat":option==="polar_bear"?"beanie":option==="santa"||option==="elf"||option==="penguin"?"santa":"none",sweater:"knit"}}/>}
          {key==="color" && <span className={`avatar-swatch avatar-swatch-${option}`}/>}
          <span>{avatarLabels[key][option]}</span>{value[key]===option && <Icon name="check" size={15}/>}
        </button>)}
      </div></fieldset>)}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  </Dialog>;
}
