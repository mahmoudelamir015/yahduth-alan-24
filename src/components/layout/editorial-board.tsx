export interface EditorialBoardMember {
  id: string;
  name: string;
  position: string;
  bio: string | null;
  avatar_url: string | null;
}

/**
 * شريط هيئة التحرير في الموقع العام — يقرأ من جدول editorial_board
 * (migration 0014). يعرض فقط الأعضاء النشطين (is_active = true) ومرتبين
 * حسب display_order. لو مفيش أعضاء، الشريط يختفي تماماً.
 */
export function EditorialBoard({
  members,
  alwaysVisible = false,
}: {
  members: readonly EditorialBoardMember[];
  alwaysVisible?: boolean;
}) {
  const items = members
    .map((member) => ({
      id: member.id,
      position: (member.position ?? "").trim(),
      name: (member.name ?? "").trim(),
    }))
    .filter((item) => item.name.length > 0);

  if (items.length === 0) return null;

  return (
    <div
      className={`${alwaysVisible ? "block" : "hidden md:block"
        } border-y border-amber-400/40 bg-[#fdfbf7]`}
    >
      <div className="container-site">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 py-3 font-body">
          {items.map((item, index) => (
            <div key={item.id} className="flex items-center gap-x-4">
              {index > 0 && (
                <>
                  {/* خط رأسي ذهبي رفيع — على الشاشات الواسعة */}
                  <span aria-hidden="true" className="hidden h-5 w-px select-none bg-amber-500/70 sm:block" />
                  {/* نقطة ذهبية — على الموبايل */}
                  <span aria-hidden="true" className="select-none text-[10px] leading-none text-amber-500 sm:hidden">
                    ●
                  </span>
                </>
              )}
              <p className="flex items-baseline gap-2 whitespace-nowrap leading-none">
                <span className="text-xs font-medium text-gray-500 sm:text-sm">{item.position}:</span>
                <span className="font-body text-sm font-bold tracking-tight text-gray-900 sm:text-base">{item.name}</span>
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
