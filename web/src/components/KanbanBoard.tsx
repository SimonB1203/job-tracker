import { useState } from 'react';
import type { SyntheticEvent } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import { FollowUpBadge } from './FollowUpBadge';
import { APPLICATIONS_KEY, useMoveApplication } from '../lib/applications';
import { formatDate } from '../lib/dates';
import { useMediaQuery } from '../lib/useMediaQuery';
import { STATUSES } from '../lib/types';
import type { ApplicationListItem, ApplicationStatus } from '../lib/types';

const columnId = (status: ApplicationStatus) => `column:${status}`;

type MoveTo = (card: ApplicationListItem, status: ApplicationStatus) => void;

// Deux affichages :
// - grand écran : les 5 colonnes côte à côte, glisser-déposer entre colonnes
// - petit écran : une colonne à la fois avec des onglets, et un menu "Statut" sur chaque carte
export function KanbanBoard({
  applications,
  dragDisabled = false,
}: {
  applications: ApplicationListItem[];
  // Pendant une recherche, seule une partie des cartes est affichée : on désactive
  // le glisser-déposer pour ne pas calculer les positions sur une liste incomplète.
  dragDisabled?: boolean;
}) {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const queryClient = useQueryClient();
  const move = useMoveApplication();
  const [activeId, setActiveId] = useState<number | null>(null);
  // Onglet affiché sur mobile : par défaut la première colonne qui contient des cartes
  const [mobileStatus, setMobileStatus] = useState<ApplicationStatus>(
    () => STATUSES.find((s) => applications.some((a) => a.status === s.value))?.value ?? 'wishlist',
  );

  const sensors = useSensors(
    // Souris : le glisser ne démarre qu'après 5 px, un simple clic ouvre toujours la carte
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    // Écran tactile : appui long de 250 ms, sinon le doigt fait défiler la page normalement
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
    // Clavier : Tab jusqu'à une carte, Espace pour la prendre, flèches, Espace pour la poser
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const cardsOf = (status: ApplicationStatus) => applications.filter((a) => a.status === status);
  const activeCard = applications.find((a) => a.id === activeId);

  // Applique un déplacement : mise à jour immédiate de l'écran + appel à l'API.
  // On part de la liste complète en cache (pas seulement des cartes filtrées affichées).
  function commitMove(
    card: ApplicationListItem,
    targetStatus: ApplicationStatus,
    insertIndex: number,
    sortOrder: number,
  ) {
    const all = queryClient.getQueryData<ApplicationListItem[]>(APPLICATIONS_KEY) ?? applications;
    const target = all.filter((a) => a.status === targetStatus && a.id !== card.id);
    target.splice(insertIndex, 0, { ...card, status: targetStatus });

    const optimistic = STATUSES.flatMap((s) =>
      s.value === targetStatus ? target : all.filter((a) => a.status === s.value && a.id !== card.id),
    );

    move.mutate({ id: card.id, status: targetStatus, sortOrder, optimistic });
  }

  // Envoie la carte en bas d'une autre colonne (menu "Statut" ou dépôt sur un onglet)
  const moveToEnd: MoveTo = (card, status) => {
    if (card.status === status) return;
    const all = queryClient.getQueryData<ApplicationListItem[]>(APPLICATIONS_KEY) ?? applications;
    const target = all.filter((a) => a.status === status && a.id !== card.id);
    const sortOrder = target.length ? Math.max(...target.map((a) => a.sortOrder)) + 1 : 0;
    commitMove(card, status, target.length, sortOrder);
  };

  function handleDragStart(event: DragStartEvent) {
    setActiveId(Number(event.active.id));
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null);
    if (!over) return;

    const card = applications.find((a) => a.id === active.id);
    if (!card) return;

    // Lâchée sur une colonne / un onglet (zone sans carte) : en bas de cette colonne
    if (typeof over.id === 'string') {
      moveToEnd(card, over.id.replace('column:', '') as ApplicationStatus);
      return;
    }

    // Lâchée sur une autre carte : on prend sa place
    const overCard = applications.find((a) => a.id === over.id);
    if (!overCard || overCard.id === card.id) return;

    const targetStatus = overCard.status;
    const source = cardsOf(targetStatus); // colonne cible avant le déplacement
    const target = source.filter((a) => a.id !== card.id); // … sans la carte déplacée
    const sameColumn = card.status === targetStatus;

    // En descendant dans la même colonne, la carte se place APRÈS celle survolée
    const movingDown = sameColumn && source.indexOf(card) < source.indexOf(overCard);
    const overIndex = target.indexOf(overCard);
    const insertIndex = movingDown ? overIndex + 1 : overIndex;
    // Valeur envoyée à l'API : la position de la carte survolée (voir route /move)
    const sortOrder = movingDown ? overCard.sortOrder + 1 : overCard.sortOrder;

    if (sameColumn && source.indexOf(card) === insertIndex) return; // rien n'a bougé
    commitMove(card, targetStatus, insertIndex, sortOrder);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      {isDesktop ? (
        <div className="grid grid-cols-5 gap-4">
          {STATUSES.map((status) => (
            <Column
              key={status.value}
              status={status}
              cards={cardsOf(status.value)}
              dragDisabled={dragDisabled}
            />
          ))}
        </div>
      ) : (
        <MobileBoard
          activeStatus={mobileStatus}
          onStatusChange={setMobileStatus}
          cardsOf={cardsOf}
          dragDisabled={dragDisabled}
          onMoveTo={moveToEnd}
        />
      )}

      {/* Copie de la carte qui suit le curseur ou le doigt pendant le glisser */}
      <DragOverlay>
        {activeCard && <CardContent application={activeCard} className="rotate-2 shadow-lg" />}
      </DragOverlay>
    </DndContext>
  );
}

// ─── Grand écran ─────────────────────────────────────────────────────────────

function Column({
  status,
  cards,
  dragDisabled,
}: {
  status: (typeof STATUSES)[number];
  cards: ApplicationListItem[];
  dragDisabled: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: columnId(status.value), disabled: dragDisabled });

  return (
    <section
      ref={setNodeRef}
      className={`flex flex-col rounded-xl p-3 transition ${isOver ? 'bg-slate-200' : 'bg-slate-100'}`}
    >
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
        <span className={`h-2 w-2 rounded-full ${status.dot}`} />
        {status.label}
        <span className="ml-auto text-slate-400">{cards.length}</span>
      </h2>

      <SortableContext items={cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        <ul className="min-h-16 flex-1 space-y-2">
          {cards.map((application) => (
            <SortableCard key={application.id} application={application} disabled={dragDisabled} />
          ))}
          {cards.length === 0 && (
            <li className="rounded-lg border border-dashed border-slate-300 p-3 text-center text-xs text-slate-400">
              {dragDisabled ? 'Aucun résultat' : 'Déposer une carte ici'}
            </li>
          )}
        </ul>
      </SortableContext>
    </section>
  );
}

// ─── Petit écran ─────────────────────────────────────────────────────────────

function MobileBoard({
  activeStatus,
  onStatusChange,
  cardsOf,
  dragDisabled,
  onMoveTo,
}: {
  activeStatus: ApplicationStatus;
  onStatusChange: (status: ApplicationStatus) => void;
  cardsOf: (status: ApplicationStatus) => ApplicationListItem[];
  dragDisabled: boolean;
  onMoveTo: MoveTo;
}) {
  const cards = cardsOf(activeStatus);
  const activeLabel = STATUSES.find((s) => s.value === activeStatus)?.label;

  return (
    <div>
      {/* Onglets collés en haut de l'écran : toujours visibles, même en faisant défiler */}
      <div
        role="tablist"
        aria-label="Statut des candidatures"
        className="sticky top-0 z-10 -mx-4 mb-3 flex gap-2 overflow-x-auto bg-slate-50/95 px-4 py-2 backdrop-blur"
      >
        {STATUSES.map((status) => (
          <StatusTab
            key={status.value}
            status={status}
            count={cardsOf(status.value).length}
            selected={status.value === activeStatus}
            onSelect={() => onStatusChange(status.value)}
            dropDisabled={dragDisabled || status.value === activeStatus}
          />
        ))}
      </div>

      <SortableContext items={cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        <ul className="space-y-2" role="tabpanel" aria-label={activeLabel}>
          {cards.map((application) => (
            <SortableCard
              key={application.id}
              application={application}
              disabled={dragDisabled}
              onMoveTo={onMoveTo}
            />
          ))}
        </ul>
      </SortableContext>

      {cards.length === 0 && (
        <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-400">
          Aucune candidature dans « {activeLabel} »
        </p>
      )}

      {!dragDisabled && cards.length > 0 && (
        <p className="mt-4 text-center text-xs text-slate-400">
          Change le statut avec le menu de la carte, ou maintiens la carte appuyée et dépose-la sur
          un onglet.
        </p>
      )}
    </div>
  );
}

// Onglet de statut, sur lequel on peut aussi déposer une carte
function StatusTab({
  status,
  count,
  selected,
  onSelect,
  dropDisabled,
}: {
  status: (typeof STATUSES)[number];
  count: number;
  selected: boolean;
  onSelect: () => void;
  dropDisabled: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: columnId(status.value), disabled: dropDisabled });

  return (
    <button
      ref={setNodeRef}
      type="button"
      role="tab"
      aria-selected={selected}
      onClick={onSelect}
      className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap ring-1 transition ${
        selected
          ? 'bg-slate-900 text-white ring-slate-900'
          : 'bg-white text-slate-600 ring-slate-200'
      } ${isOver ? 'scale-110 ring-2 ring-blue-500' : ''}`}
    >
      <span className={`h-2 w-2 rounded-full ${status.dot}`} />
      {status.label}
      <span className={selected ? 'text-slate-300' : 'text-slate-400'}>{count}</span>
    </button>
  );
}

// ─── Cartes ──────────────────────────────────────────────────────────────────

function SortableCard({
  application,
  disabled,
  onMoveTo,
}: {
  application: ApplicationListItem;
  disabled: boolean;
  onMoveTo?: MoveTo;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: application.id,
    disabled,
  });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={isDragging ? 'opacity-40' : ''}
      {...attributes}
      {...listeners}
    >
      <CardContent application={application} draggable={!disabled} onMoveTo={onMoveTo} />
    </li>
  );
}

// Empêche un contrôle de la carte (lien, menu) de déclencher le glisser
const stopDrag = {
  onMouseDown: (e: SyntheticEvent) => e.stopPropagation(),
  onTouchStart: (e: SyntheticEvent) => e.stopPropagation(),
  onKeyDown: (e: SyntheticEvent) => e.stopPropagation(),
};

function CardContent({
  application,
  draggable = true,
  onMoveTo,
  className = '',
}: {
  application: ApplicationListItem;
  draggable?: boolean;
  onMoveTo?: MoveTo;
  className?: string;
}) {
  return (
    <div
      className={`rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200 select-none [-webkit-touch-callout:none] ${
        draggable ? 'cursor-grab active:cursor-grabbing' : ''
      } ${className}`}
    >
      <Link
        to={`/applications/${application.id}`}
        className="font-medium hover:underline"
        {...stopDrag}
      >
        {application.position}
      </Link>
      <p className="text-sm text-slate-600">{application.company.name}</p>

      {(application.appliedAt || application.followUpAt) && (
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
          {application.appliedAt && (
            <span className="text-xs text-slate-400">Envoyée le {formatDate(application.appliedAt)}</span>
          )}
          <FollowUpBadge application={application} />
        </div>
      )}

      {/* Mobile : menu natif du téléphone pour changer de statut, bien plus simple qu'un glisser */}
      {onMoveTo && (
        <label className="mt-3 flex items-center justify-end gap-2 text-xs text-slate-500">
          Statut
          <select
            value={application.status}
            onChange={(e) => onMoveTo(application, e.target.value as ApplicationStatus)}
            className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900"
            {...stopDrag}
          >
            {STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
