import { Switch, Route, Link, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Game from "@/pages/game";
import NotFound from "@/pages/not-found";
import { DIFFICULTY } from "@shared/schema";
function Router() { return (<Switch><Route path="/" component={Game} /><Route path="/help/:id">{(p) => <p id="help">Page {p.id}: press Push.</p>}</Route><Route component={NotFound} /></Switch>); }
export default function App() { return (<QueryClientProvider client={queryClient}><TooltipProvider><Toaster /><Router /><i>{DIFFICULTY}</i></TooltipProvider></QueryClientProvider>); }
