import { useLocation, useNavigate } from "react-router-dom";
import { Download, Loader2, LogOut, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AvatarEditor } from "@/components/AvatarEditor";
import { SheetHeader } from "@/components/shell/SheetHeader";
import { useProfileForm } from "@/hooks/useProfileForm";
import { useUpdateAvatar } from "@/hooks/useUser";
import { useLogout } from "@/hooks/useLogout";
import { useThemeStore, type ThemePreference } from "@/store/themeStore";
import { getInstallPlatform, usePwaInstallStore } from "@/lib/pwaInstall";
import { BREAKPOINTS, useMediaQuery } from "@/hooks/useMediaQuery";
import { PhoneScreen } from "@/components/phone/PhoneScreen";
import { PushNotificationsSection } from "@/components/push/PushNotificationsSection";

const THEMES: { value: ThemePreference; label: string }[] = [
  { value: "light", label: "Светлая" },
  { value: "dark", label: "Тёмная" },
  { value: "system", label: "Как в системе" },
];

function AccountSkeleton() {
  return (
    <div className="grid max-w-[760px] content-start gap-[26px] px-8 py-6" aria-hidden>
      <div className="flex flex-wrap items-center gap-8">
        <Skeleton className="h-[152px] w-[152px] rounded-full" />
        <div className="grid flex-[1_1_300px] gap-2">
          <Skeleton className="h-3.5 w-12" />
          <Skeleton className="h-10" />
        </div>
      </div>
      <Skeleton className="h-9 w-80" />
    </div>
  );
}

/**
 * «Мой аккаунт»: your picture, name, theme and notifications on this device, plus sign-out. On desktop it fills the sheet next to
 * the space list (AppLayout wraps non-space pages in a sheet).
 */
export default function ProfilePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isLoading, formData, handleChange, handleSubmit, isPending } = useProfileForm();
  const updateAvatar = useUpdateAvatar();
  const logout = useLogout();
  const preference = useThemeStore((s) => s.preference);
  const setPreference = useThemeStore((s) => s.setPreference);
  const canInstall = usePwaInstallStore((s) => getInstallPlatform(s) !== "unsupported");
  const openInstallSheet = usePwaInstallStore((s) => s.setSheetOpen);
  const isDesktop = useMediaQuery(BREAKPOINTS.md);

  // Back where you came from; a direct link has nowhere to go back to
  const close = () => (location.key !== "default" ? navigate(-1) : navigate("/spaces", { replace: true }));

  const name = user?.displayName || user?.username || "Пользователь";
  const isDirty = !!user && formData.displayName.trim() !== (user.displayName ?? "");
  const canSave = isDirty && !!formData.displayName.trim() && !isPending;

  const avatarEditor = user ? (
    <AvatarEditor
      variant="compact"
      person
      seed={user.id}
      name={name}
      avatarUrl={user.avatarUrl}
      upload={(file) => updateAvatar.mutateAsync(file)}
      isUploading={updateAvatar.isPending}
      editLabel="Загрузить фото"
      successDescription="Новая фотография профиля сохранена."
    />
  ) : null;

  const fields = user ? (
    <>
      <div className="grid gap-1.5">
        <Label htmlFor="account-name" className="text-[13px] font-[650] leading-[18px]">
          Имя
        </Label>
        <Input
          id="account-name"
          name="displayName"
          value={formData.displayName}
          onChange={handleChange}
          placeholder="Как вас зовут"
          disabled={isPending}
          aria-describedby="account-name-hint"
          className="pointer-coarse:text-[16px]"
        />
        <span id="account-name-hint" className="text-meta text-faint-foreground">
          Так вас видят в чатах и в списке участников
        </span>
      </div>
      <div className="grid gap-1.5">
        <span className="text-[13px] font-[650] leading-[18px]">Имя пользователя</span>
        <div className="flex h-10 min-w-0 items-center rounded-row bg-well px-3 font-mono text-[13px] text-muted-foreground">
          <span className="truncate">{user.username}</span>
        </div>
        <span className="text-meta text-faint-foreground">По нему вас находят, чтобы добавить в спейс. Изменить его нельзя.</span>
      </div>
    </>
  ) : null;

  const theme = (
    <div className="grid gap-2.5">
      <b className="text-[13px] font-bold">Оформление</b>
      <Tabs value={preference} onValueChange={(value) => setPreference(value as ThemePreference)}>
        <TabsList aria-label="Тема" className="mt-0 max-md:grid max-md:w-full max-md:grid-cols-3">
          {THEMES.map((item) => (
            <TabsTrigger key={item.value} value={item.value}>
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
  );

  const secondaryActions = (
    <>
      <Button type="button" variant="ghost" onClick={() => void logout()} className="max-md:h-control-touch">
        <LogOut className="h-4 w-4" />
        Выйти из аккаунта
      </Button>
      {canInstall ? (
        <Button type="button" variant="ghost" onClick={() => openInstallSheet(true)} className="max-md:h-control-touch">
          <Download className="h-4 w-4" />
          Установить приложение
        </Button>
      ) : null}
    </>
  );

  // Phones: full-screen page with a floating back button and «Сохранить», content in one column
  if (!isDesktop) {
    return (
      <div className="relative h-full">
        <PhoneScreen
          onBack={close}
          actions={
            user ? (
              <Button
                type="submit"
                form="account-form"
                size="lg"
                className="h-control-touch rounded-capsule px-5 shadow-float"
                disabled={!canSave}
              >
                {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Сохранить
              </Button>
            ) : null
          }
        >
          {isLoading ? (
            <div className="grid justify-items-center gap-[18px] px-[18px] pt-1" aria-hidden>
              <Skeleton className="h-[152px] w-[152px] rounded-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : !user ? (
            <p className="px-[18px] py-6 text-[13.5px] text-muted-foreground">Не удалось загрузить профиль.</p>
          ) : (
            <form id="account-form" onSubmit={handleSubmit} className="grid grid-cols-[minmax(0,1fr)] gap-[18px] px-[18px] pt-1">
              <h1 className="sr-only">Мой аккаунт</h1>
              <div className="justify-self-center">{avatarEditor}</div>
              {fields}
              {theme}
              <PushNotificationsSection userId={user.id} layout="phone" />
              <div className="grid">{secondaryActions}</div>
            </form>
          )}
        </PhoneScreen>
      </div>
    );
  }

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      <SheetHeader
        frosted={false}
        title={
          <div className="grid min-w-0">
            <h1 className="truncate text-[18px] font-extrabold leading-[1.15] tracking-[-0.02em]">Мой аккаунт</h1>
            <span className="truncate text-meta text-muted-foreground">Настройки видны только вам</span>
          </div>
        }
        actions={
          <Button variant="ghost" size="icon" onClick={close} aria-label="Закрыть" title="Закрыть">
            <X className="h-4 w-4" />
          </Button>
        }
      />

      <div className="min-h-0 flex-1 overflow-y-auto pt-sheet-header">
        <div className="mx-auto w-full max-w-[1360px]">
          {isLoading ? (
            <AccountSkeleton />
          ) : !user ? (
            <p className="px-8 py-6 text-[13.5px] text-muted-foreground">Не удалось загрузить профиль.</p>
          ) : (
            <form onSubmit={handleSubmit} className="grid max-w-[760px] content-start gap-[26px] px-8 py-6">
              <div className="flex flex-wrap items-center gap-8">
                {avatarEditor}
                <div className="grid min-w-0 flex-[1_1_300px] gap-[18px]">{fields}</div>
              </div>

              {theme}

              <PushNotificationsSection userId={user.id} layout="desktop" />

              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={!canSave}>
                  {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Сохранить
                </Button>
                {secondaryActions}
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
