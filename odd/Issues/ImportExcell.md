

## Error Type
Console Error

## Error Message
Base UI: A component that acts as a button expected a native <button> because the `nativeButton` prop is true. Rendering a non-<button> removes native button semantics, which can impact forms and accessibility. Use a real <button> in the `render` prop, or set `nativeButton` to `false`.
    at Button (http://localhost:3000/_next/static/chunks/src_1ekp-2ek0cqyi._.js:2521:214)
    at http://localhost:3000/_next/static/chunks/src_1ekp-2ek0cqyi._.js:2100:261
    at Array.map (<anonymous>)
    at PostulacionesTable (http://localhost:3000/_next/static/chunks/src_1ekp-2ek0cqyi._.js:1981:45)
    at PostulacionesView (http://localhost:3000/_next/static/chunks/src_1ekp-2ek0cqyi._.js:2377:226)
    at Home (about://React/Prerender/C:%5CProjectDevs%5Ctrackerpos%5C.next%5Cdev%5Cserver%5Cchunks%5Cssr%5C%5Broot-of-the-server%5D__1t73n5r2hl0bj._.js?10:27:263)


    at Button (src/components/ui/button.tsx:49:5)
    at <unknown> (src/components/postulaciones/postulaciones-table.tsx:88:21)
    at Array.map (<anonymous>:null:null)
    at PostulacionesTable (src/components/postulaciones/postulaciones-table.tsx:59:26)
    at PostulacionesView (src/components/postulaciones/postulaciones-view.tsx:106:9)
    at Home (src\app\page.tsx:4:10)
    at Button (src/components/ui/button.tsx:49:5)
    at <unknown> (src/components/postulaciones/postulaciones-table.tsx:88:21)
    at Array.map (<anonymous>:null:null)
    at PostulacionesTable (src/components/postulaciones/postulaciones-table.tsx:59:26)
    at PostulacionesView (src/components/postulaciones/postulaciones-view.tsx:106:9)
    at Home (src\app\page.tsx:4:10)

## Code Frame
  47 | }: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  48 |   return (
> 49 |     <ButtonPrimitive
     |     ^
  50 |       data-slot="button"
  51 |       className={cn(buttonVariants({ variant, size, className }))}
  52 |       {...props}

Next.js version: 16.5.0 (Turbopack)
