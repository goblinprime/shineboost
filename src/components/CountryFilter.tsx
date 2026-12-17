import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { COUNTRIES } from '@/lib/constants';
import { Globe, MapPin } from 'lucide-react';

interface CountryFilterProps {
  value: string;
  onChange: (value: string) => void;
}

export const CountryFilter = ({ value, onChange }: CountryFilterProps) => {
  return (
    <div className="flex items-center gap-2">
      <Globe className="h-4 w-4 text-muted-foreground" />
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-[220px]">
          <SelectValue placeholder="Select region" />
        </SelectTrigger>
        <SelectContent className="max-h-[300px]">
          <SelectItem value="auto">
            <div className="flex items-center gap-2">
              <MapPin className="h-3 w-3" />
              Auto (Geo-targeted)
            </div>
          </SelectItem>
          {COUNTRIES.map(country => (
            <SelectItem key={country} value={country}>
              {country === 'global' ? '🌍 Global' : country}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};
