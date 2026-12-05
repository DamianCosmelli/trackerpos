"use client";

import { useState } from "react";
import { Check, ChevronsUpDown, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "cn";
import type { Catalogo } from "@/lib/types";

interface CreatableMultiComboboxProps {
  items: Catalogo[];
  value: string[];
  onChange: (ids: string[]) => void;
  onCreate: (nombre: string) => Promise<Catalogo>;
  placeholder: string;
}

export function CreatableMultiCombobox({ items, value, onChange, onCreate, placeholder }: CreatableMultiComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);

  const selectedItems = items.filter((i) => value.includes(i.id));
  const exactMatch = items.some((i) => i.nombre.toLowerCase() === search.trim().toLowerCase());
  const canCreate = search.trim().length > 0 && !exactMatch;

  function toggle(id: string) {
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  }

  async function handleCreate() {
    const nombre = search.trim();
    if (!nombre) return;
    setCreating(true);
    try {
      const created = await onCreate(nombre);
      onChange([...value, created.id]);
      setSearch("");
    } finally {
      setCreating(false);
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button type="button" variant="outline" role="combobox" aria-expanded={open} className="h-auto min-h-9 w-full justify-between font-normal" />
        }
      >
        <div className="flex flex-wrap gap-1">
          {selectedItems.length === 0 && <span className="text-muted-foreground">{placeholder}</span>}
          {selectedItems.map((item) => (
            <Badge key={item.id} variant="secondary" className="gap-1">
              {item.nombre}
              <span
                role="button"
                tabIndex={0}
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  toggle(item.id);
                }}
              >
                <X className="size-3" />
              </span>
            </Badge>
          ))}
        </div>
        <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
      </PopoverTrigger>
      <PopoverContent className="w-(--anchor-width) p-0">
        <Command shouldFilter={false}>
          <CommandInput placeholder={placeholder} value={search} onValueChange={setSearch} />
          <CommandList>
            <CommandEmpty>Sin resultados.</CommandEmpty>
            <CommandGroup>
              {items
                .filter((i) => i.nombre.toLowerCase().includes(search.trim().toLowerCase()))
                .map((item) => (
                  <CommandItem key={item.id} value={item.id} onSelect={() => toggle(item.id)}>
                    <Check className={cn("size-4", value.includes(item.id) ? "opacity-100" : "opacity-0")} />
                    {item.nombre}
                  </CommandItem>
                ))}
              {canCreate && (
                <CommandItem value={`__create__${search}`} onSelect={handleCreate} disabled={creating}>
                  <Plus className="size-4" />
                  Crear &quot;{search.trim()}&quot;
                </CommandItem>
              )}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
