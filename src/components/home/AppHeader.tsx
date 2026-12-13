type AppHeaderProps = {
  title?: string;
  description?: string;
};

export default function AppHeader({ title, description }: AppHeaderProps) {
  // Split the description into characters
  const chars = typeof description === "string" ? description.split(" ") : [];

  return (
    <div className="flex flex-col gap-4 items-start w-full">
      {title && (
        <div className="flex justify-center items-center">
          <span className="text-base font-medium text-ink whitespace-nowrap">
            {title}
          </span>
        </div>
      )}

      <h2 className="text-xl sm:text-2xl md:text-3xl font-semibold text-start leading-tight">
        {chars.length >= 3 ? (
          <>
            <span className="text-ink">{chars[0]} </span>
            <span className="text-sky">{chars[1] + " " + chars[2]} </span>
            <span className="text-ink">
              {" "}
              {chars.slice(3).join(" ")}
            </span>
          </>
        ) : (
          <span className="text-ink">{description}</span>
        )}
      </h2>
    </div>
  );
}
