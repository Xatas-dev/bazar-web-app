import { useJoinRequests } from "@/hooks/useJoinRequests";
import { RequestsContent } from "@/components/settings/SettingsRequests";
import { PhoneScreen, PhoneScreenTitle } from "./PhoneScreen";

/** Phone «Заявки»: everyone waiting to join, with «Отклонить» / «Принять» as icon buttons */
export function PhoneRequests({ spaceId, onBack }: { spaceId: number; onBack: () => void }) {
  const { data } = useJoinRequests(spaceId);
  const total = data?.pages[0]?.total;

  return (
    <PhoneScreen onBack={onBack}>
      <PhoneScreenTitle meta={total || undefined}>Заявки</PhoneScreenTitle>
      <RequestsContent spaceId={spaceId} compact />
    </PhoneScreen>
  );
}
