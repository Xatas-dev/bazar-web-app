import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SpaceAvatar } from "@/components/spaces/SpaceAvatar";
import { useCreateSpace } from "@/hooks/useSpaces";
import { useCreateSpaceDialog } from "@/store/createSpaceDialogStore";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { BREAKPOINTS, useMediaQuery } from "@/hooks/useMediaQuery";

/** «Создать спейс»: a name with a live avatar preview; the new space opens right away */
export function CreateSpaceDialog() {
  const open = useCreateSpaceDialog((s) => s.open);
  const setOpen = useCreateSpaceDialog((s) => s.setOpen);
  const createSpace = useCreateSpace();
  const navigate = useNavigate();
  const isDesktop = useMediaQuery(BREAKPOINTS.md);
  const [name, setName] = useState("");
  const trimmed = name.trim();

  // A fresh, empty form every time it opens
  useEffect(() => {
    if (open) setName("");
  }, [open]);

  const handleCreate = () => {
    if (!trimmed || createSpace.isPending) return;
    createSpace.mutate(trimmed, {
      onSuccess: (space) => {
        setOpen(false);
        navigate(`/spaces/${space.id}`);
      },
    });
  };

  const form = (
    <form
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        handleCreate();
      }}
    >
      <div className="flex items-end gap-3.5">
        <SpaceAvatar name={trimmed || "Новый спейс"} className="h-14 w-14 shrink-0" fallbackClassName="text-[19px]" />
        <div className="grid min-w-0 flex-1 gap-1.5">
          <Label htmlFor="create-space-name" className="text-[13px] font-[650] leading-[18px]">
            Название
          </Label>
          <Input
            id="create-space-name"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Например, «Дизайн-продукт»"
            disabled={createSpace.isPending}
            enterKeyHint="go"
            className="pointer-coarse:text-[16px]"
          />
        </div>
      </div>
      {isDesktop ? (
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setOpen(false)} disabled={createSpace.isPending}>
            Отмена
          </Button>
          <Button type="submit" disabled={!trimmed || createSpace.isPending}>
            {createSpace.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Создать спейс
          </Button>
        </div>
      ) : (
        <Button type="submit" size="lg" className="h-control-touch w-full" disabled={!trimmed || createSpace.isPending}>
          {createSpace.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Создать спейс
        </Button>
      )}
    </form>
  );

  const handleOpenChange = (next: boolean) => !createSpace.isPending && setOpen(next);

  // Phones: a bottom sheet over the space list
  if (!isDesktop) {
    return (
      <Sheet open={open} onOpenChange={handleOpenChange}>
        <SheetContent
          side="bottom"
          showClose={false}
          aria-describedby={undefined}
          className="grid gap-3.5 rounded-t-sheet border-x-0 border-b-0 px-4 pb-[calc(env(safe-area-inset-bottom)+28px)] pt-2.5"
        >
          <span aria-hidden className="mx-auto h-[5px] w-[38px] rounded-[3px] bg-faint-foreground/50" />
          <SheetTitle className="text-title">Создать спейс</SheetTitle>
          {form}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-[560px] gap-5 p-6">
        <DialogHeader className="pr-8 text-left">
          <DialogTitle className="text-title">Создать спейс</DialogTitle>
        </DialogHeader>
        {form}
      </DialogContent>
    </Dialog>
  );
}
