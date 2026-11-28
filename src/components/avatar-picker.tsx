"use client";
import { avatarChoices, avatarLabels, type Avatar } from "@/lib/avatar";
import { AvatarFigure } from "./avatar";
import { Dialog } from "./dialog";
import { Icon } from "./icons";
import { StickyPreview } from "./sticky-preview";

export function AvatarPicker({value,onChange,onSave,onClose,busy,error}:{value:Avatar;onChange:(value:Avatar)=>void;onSave:()=>void;onClose:()=>void;busy:boolean;error?:string}) {
  const headwear=["none","santa","beanie","earmuffs","crown","tophat","beret","hood","party"] as const;
  const neckwear=["none","classic","thick","bow","tie","kerchief"] as const;
  const selectedHat=value.hat==="wintercap"?"beanie":value.hat;
  const selectedNeck=({berry:"classic",forest:"thick",plum:"classic",thin:"classic",gold:"bow",ice:"tie",collar:"thick"} as Record<string,string>)[value.scarf]??value.scarf;
  const colors=<div className="avatar-color-strip" role="group" aria-label="Farge på hodeplagg og halsplagg">
    {avatarChoices.color.map(option=><button type="button" key={option} title={avatarLabels.color[option]} aria-label={`Farge på hodeplagg og halsplagg: ${avatarLabels.color[option]}`} className={`avatar-color-choice${value.color===option?" selected":""}`} aria-pressed={value.color===option} onClick={()=>onChange({...value,color:option,hatColor:option})}>
      <span className={`avatar-swatch avatar-swatch-${option}`}/>
    </button>)}
  </div>;
  return <Dialog title="Rediger avatar" onClose={onClose} wide className="avatar-picker-dialog" footer={<div className="dialog-actions"><button type="button" className="button secondary" onClick={onClose}>Avbryt</button><button type="button" className="button primary" disabled={busy} onClick={onSave}>{busy?"Lagrer …":"Lagre avatar"}<Icon name="check" size={17}/></button></div>}>
    <div className="avatar-picker appearance-picker">
      <StickyPreview label={avatarLabels.character[value.character]} mini={<><span className="sticky-preview-thumb avatar-thumb"><AvatarFigure value={value}/></span><span>{avatarLabels.character[value.character]}</span></>}>
        <figure className="avatar-preview appearance-preview"><AvatarFigure value={value} title="Forhåndsvisning av avataren din"/><figcaption>{avatarLabels.character[value.character]}</figcaption></figure>
      </StickyPreview>
      <fieldset className="appearance-fieldset"><legend>Figur</legend><div className="avatar-options avatar-options-character">
        {avatarChoices.character.map(option=><button type="button" key={option} className={`avatar-option${value.character===option?" selected":""}`} aria-pressed={value.character===option} onClick={()=>onChange({...value,character:option})}>
          <AvatarFigure value={{...value,character:option}}/><span>{avatarLabels.character[option]}</span>{value.character===option && <Icon name="check" size={15}/>}
        </button>)}
      </div></fieldset>
      <fieldset className="appearance-fieldset"><legend>Hodeplagg</legend><div className="avatar-options avatar-options-hat">
        {headwear.map(option=><button type="button" key={option} className={`avatar-option${selectedHat===option?" selected":""}`} aria-pressed={selectedHat===option} onClick={()=>onChange({...value,hat:option})}><span>{avatarLabels.hat[option]}</span>{selectedHat===option && <Icon name="check" size={15}/>}</button>)}
      </div></fieldset>
      <fieldset className="appearance-fieldset"><legend>Halsplagg</legend><div className="avatar-options avatar-options-scarf">
        {neckwear.map(option=><button type="button" key={option} className={`avatar-option${selectedNeck===option?" selected":""}`} aria-pressed={selectedNeck===option} onClick={()=>onChange({...value,scarf:option})}><span>{avatarLabels.scarf[option]}</span>{selectedNeck===option && <Icon name="check" size={15}/>}</button>)}
      </div></fieldset>
      <fieldset className="appearance-fieldset"><legend>Farge på hodeplagg og halsplagg</legend>{colors}</fieldset>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  </Dialog>;
}
