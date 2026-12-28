import Lean
import Euler
/-! Which modules of Mathlib each file of Euler uses: the constants named by its declarations and
their proofs. One line per pair, on the standard output. Run by mathlib.mjs. -/
open Lean
run_cmd do
  let env ← getEnv
  let mods := env.header.moduleNames
  for i in [0:mods.size] do
    unless (`Euler).isPrefixOf mods[i]! do continue
    let mut seen : Std.HashSet Name := {}
    for c in env.header.moduleData[i]!.constNames do
      let some info := env.find? c | continue
      let mut cs := info.type.getUsedConstants
      if let some v := info.value? (allowOpaque := true) then cs := cs ++ v.getUsedConstants
      for d in cs do
        if let some j := env.getModuleIdxFor? d then
          let m := mods[j.toNat]!
          if (`Mathlib).isPrefixOf m then seen := seen.insert m
    for m in seen.toList do IO.println s!"{mods[i]!} {m}"
