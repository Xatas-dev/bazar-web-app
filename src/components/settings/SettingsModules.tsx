import { Folder, Info, MessageSquare } from "lucide-react";

const MODULES = [
  { icon: MessageSquare, name: "Чат", text: "Сообщения всех участников спейса" },
  { icon: Folder, name: "Файлы", text: "Общие файлы и папки" },
];

/** «Модули»: what the space has. Adding and removing modules has no API yet. */
export function SettingsModules() {
  return (
    <div className="grid content-start gap-[18px] px-8 py-5">
      <h2 className="text-[18px] font-extrabold tracking-[-0.02em]">Модули · {MODULES.length}</h2>
      <div className="grid">
        {MODULES.map(({ icon: Icon, name, text }) => (
          <div key={name} className="flex items-center gap-3.5 border-b border-hairline py-2.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-row bg-primary-soft text-primary-text">
              <Icon className="h-[18px] w-[18px]" />
            </span>
            <span className="grid min-w-0">
              <b className="text-[14px] font-[650]">{name}</b>
              <span className="text-meta text-muted-foreground">{text}</span>
            </span>
          </div>
        ))}
      </div>
      <p role="status" className="flex items-center gap-2.5 text-[13.5px] font-medium leading-[1.35] text-muted-foreground">
        <Info className="h-[18px] w-[18px] shrink-0 text-faint-foreground" />
        Добавлять и убирать модули можно будет в одном из следующих обновлений.
      </p>
    </div>
  );
}
