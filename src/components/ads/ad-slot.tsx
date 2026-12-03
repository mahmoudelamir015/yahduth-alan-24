import { AdSenseUnit } from "@/components/ads/adsense-unit";
import { AdUnit } from "@/components/ads/ad-unit";
import { adsForPlacement, adsenseSettings, isValidPublisherId, type AdPlacement } from "@/lib/ads";

/**
 * مكان إعلاني في الموقع العام.
 *
 * بيختفي تماماً (null) لو مفيش إعلان ولا أدسنس مفعّل في المكان ده — عشان
 * المسافات والتصميم ميتأثروش لما تكون الإعلانات فاضية.
 *
 * نوع الإعلان adsense معناه "المكان ده يتحط فيه وحدة جوجل" — والوحدة نفسها
 * بتتولّد من الـ Publisher ID في الإعدادات (مش HTML).
 */
export async function AdSlot({ placement, className }: { placement: AdPlacement; className?: string }) {
  const [ads, adsense] = await Promise.all([adsForPlacement(placement), adsenseSettings()]);
  const units = ads.filter((ad) => ad.type !== "adsense");
  const publisherId = adsense.publisherId;
  const showAdsense =
    adsense.enabled &&
    isValidPublisherId(publisherId) &&
    ads.some((ad) => ad.type === "adsense");

  if (units.length === 0 && !(showAdsense && publisherId)) return null;

  return (
    <div className={className}>
      <div className="flex flex-col gap-3">
        {units.map((ad) => (
          <AdUnit key={ad.id} ad={ad} />
        ))}
        {showAdsense && publisherId && <AdSenseUnit publisherId={publisherId} placement={placement} />}
      </div>
    </div>
  );
}
