"use client";

import {
  identityTypesForNationality,
  isSaudiBookingNationality,
  resolveIdentityType,
  type IdentityType,
} from "@/lib/booking-identity";
import { cn } from "@/lib/utils";

type IdentityFieldsProps = {
  nationalityId?: number | null;
  nationalityName?: string | null;
  identityType?: string | null;
  nationalId: string;
  onIdentityTypeChange: (type: IdentityType) => void;
  onNationalIdChange: (value: string) => void;
  error?: string | null;
  disabled?: boolean;
  id?: string;
  dataField?: string;
  labels: {
    type: string;
    number: string;
    numberPlaceholder: string;
    types: Record<IdentityType, string>;
  };
  className?: string;
  labelClassName?: string;
  inputClassName?: string;
  selectClassName?: string;
  errorClassName?: string;
};

export default function IdentityFields({
  nationalityId,
  nationalityName,
  identityType,
  nationalId,
  onIdentityTypeChange,
  onNationalIdChange,
  error = null,
  disabled = false,
  id = "national_id",
  dataField,
  labels,
  className,
  labelClassName = "block text-sm font-semibold text-ink-soft mb-1.5",
  inputClassName,
  selectClassName,
  errorClassName = "text-danger text-sm mt-1",
}: IdentityFieldsProps) {
  const saudi = isSaudiBookingNationality(nationalityId, nationalityName);
  const types = identityTypesForNationality(nationalityId, nationalityName);
  const resolvedType = resolveIdentityType(
    identityType,
    nationalityId,
    nationalityName,
    nationalId,
  );
  const showTypePicker = !saudi && nationalityId != null;

  return (
    <div className={cn("grid grid-cols-1 gap-3", showTypePicker && "sm:grid-cols-2", className)}>
      {showTypePicker ? (
        <label className="flex flex-col gap-1.5">
          <span className={labelClassName}>{labels.type} *</span>
          <select
            value={resolvedType}
            disabled={disabled}
            onChange={(event) =>
              onIdentityTypeChange(event.target.value as IdentityType)
            }
            className={selectClassName}
          >
            {types.map((type) => (
              <option key={type} value={type}>
                {labels.types[type]}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <label className="flex flex-col gap-1.5">
        <span className={labelClassName}>{labels.number} *</span>
        <input
          id={id}
          data-offer-field={dataField}
          type="text"
          inputMode={resolvedType === "passport" ? "text" : "numeric"}
          autoComplete="off"
          required
          disabled={disabled}
          value={nationalId}
          onChange={(event) => onNationalIdChange(event.target.value)}
          placeholder={labels.numberPlaceholder}
          aria-invalid={Boolean(error)}
          className={cn(inputClassName, error && "border-danger")}
        />
        {error ? <p className={errorClassName}>{error}</p> : null}
      </label>
    </div>
  );
}
