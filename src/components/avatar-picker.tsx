"use client";
import { avatarChoices, avatarLabels, type Avatar } from "@/lib/avatar";
import { AvatarFigure } from "./avatar";
import { Dialog } from "./dialog";
import { Icon } from "./icons";

export function AvatarPicker({value,onChange,onSave,onClose,busy,error}:{value:Avatar;onChange:(value:Avatar)=>void;onSave:()=>void;onClose:()=>void;busy:boolean;error?:string}) {
  const headwear=["none","santa","beanie","earmuffs","crown","tophat","beret","hood","party"] as const;
  const neckwear=["none","classic","thick","thin","bow","tie","kerchief"] as const;
  const selectedHat=value.hat==="wintercap"?"beanie":value.hat;
  const selectedNeck=({berry:"classic",forest:"thick",plum:"thin",gold:"bow",ice:"tie",collar:"thick"} as Record<string,string>)[value.scarf]??value.scarf;
  const colors=(field:"hatColor"|"color",label:string)=><div className="avatar-color-strip" role="group" aria-label={label}>
    {avatarChoices.color.map(option=><button type="button" key={option} title={avatarLabels.color[option]} aria-label={`${label}: ${avatarLabels.color[option]}`} className={`avatar-color-choice${(field==="hatColor"?(value.hatColor??value.color):value.color)===option?" selected":""}`} aria-pressed={(field==="hatColor"?(value.hatColor??value.color):value.color)===option} onClick={()=>onChange(field==="hatColor"?{...value,hatColor:option}:{...value,hatColor:value.hatColor??value.color,color:option})}>
      <span className={`avatar-swatch avatar-swatch-${option}`}/>
    </button>)}
  </div>;
  return <Dialog title="Rediger avatar" onClose={onClose} wide className="avatar-picker-dialog" footer={<div className="dialog-actions"><button type="button" className="button secondary" onClick={onClose}>Avbryt</button><button type="button" className="button primary" disabled={busy} onClick={onSave}>{busy?"Lagrer …":"Lagre avatar"}<Icon name="check" size={17}/></button></div>}>
    <div className="avatar-picker appearance-picker">
      <figure className="avatar-preview appearance-preview"><AvatarFigure value={value} title="Forhåndsvisning av avataren din"/><figcaption>{avatarLabels.character[value.character]}</figcaption></figure>
      <fieldset className="appearance-fieldset"><legend>Figur</legend><div className="avatar-options avatar-options-character">
        {avatarChoices.character.map(option=><button type="button" key={option} className={`avatar-option${value.character===option?" selected":""}`} aria-pressed={value.character===option} onClick={()=>onChange({...value,character:option})}>
          <AvatarFigure value={{...value,character:option,hat:option==="snowman"?"tophat":option==="polar_bear"?"beanie":option==="santa"||option==="mrs_claus"||option==="elf"||option==="elf_woman"||option==="penguin"?"santa":"none"}}/><span>{avatarLabels.character[option]}</span>{value.character===option && <Icon name="check" size={15}/>}
        </button>)}
      </div></fieldset>
      <fieldset className="appearance-fieldset"><legend>Hodeplagg</legend><div className="avatar-options avatar-options-hat">
        {headwear.map(option=><button type="button" key={option} className={`avatar-option${selectedHat===option?" selected":""}`} aria-pressed={selectedHat===option} onClick={()=>onChange({...value,hat:option})}><span>{avatarLabels.hat[option]}</span>{selectedHat===option && <Icon name="check" size={15}/>}</button>)}
      </div>{colors("hatColor","Farge på hodeplagg")}</fieldset>
      <fieldset className="appearance-fieldset"><legend>Halsplagg</legend><div className="avatar-options avatar-options-scarf">
        {neckwear.map(option=><button type="button" key={option} className={`avatar-option${selectedNeck===option?" selected":""}`} aria-pressed={selectedNeck===option} onClick={()=>onChange({...value,scarf:option})}><span>{avatarLabels.scarf[option]}</span>{selectedNeck===option && <Icon name="check" size={15}/>}</button>)}
      </div>{colors("color","Farge på halsplagg")}</fieldset>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  </Dialog>;
}
