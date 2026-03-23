import React, { useState, useEffect } from 'react';
import { Hotel, RotateCcw, Shuffle, BookOpen, User } from 'lucide-react';

interface Room {
  id: number;
  floor: number;
  pos: number; // 1 to 10
  isBooked: boolean;
}

const TOTAL_FLOORS = 10;
const ROOMS_PER_FLOOR = 10;
const TOP_FLOOR_ROOMS = 7;

const generateInitialRooms = (): Room[] => {
  const rooms: Room[] = [];
  for (let f = 1; f <= TOTAL_FLOORS; f++) {
    const roomsOnFloor = f === 10 ? TOP_FLOOR_ROOMS : ROOMS_PER_FLOOR;
    for (let p = 1; p <= roomsOnFloor; p++) {
      rooms.push({
        id: f === 10 ? 1000 + p : f * 100 + p,
        floor: f,
        pos: p,
        isBooked: false,
      });
    }
  }
  return rooms;
};

const calculateTravelTime = (r1: Room, r2: Room): number => {
  if (r1.floor === r2.floor) {
    return Math.abs(r1.pos - r2.pos);
  }
  // To lift (pos 0) + vertical + from lift (pos 0)
  return r1.pos + Math.abs(r1.floor - r2.floor) * 2 + r2.pos;
};

const App: React.FC = () => {
  const [rooms, setRooms] = useState<Room[]>(generateInitialRooms());
  const [bookingCount, setBookingCount] = useState<number>(1);
  const [message, setMessage] = useState<string>('');
  const [lastBookedIds, setLastBookedIds] = useState<number[]>([]);

  const resetBookings = () => {
    setRooms(generateInitialRooms());
    setLastBookedIds([]);
    setMessage('All bookings reset.');
  };

  const randomizeOccupancy = () => {
    const newRooms = rooms.map(room => ({
      ...room,
      isBooked: Math.random() > 0.7, // ~30% already booked
    }));
    setRooms(newRooms);
    setLastBookedIds([]);
    setMessage('Random occupancy generated.');
  };

  const findBestRooms = (count: number): Room[] | null => {
    const availableRooms = rooms.filter(r => !r.isBooked);
    if (availableRooms.length < count) return null;

  // 1. Try to find rooms on the same floor first
    let bestFloorRooms: Room[] | null = null;
    let minFloorSpan = Infinity;

    for (let f = 1; f <= TOTAL_FLOORS; f++) {
      const floorRooms = availableRooms.filter(r => r.floor === f);
      if (floorRooms.length >= count) {

        floorRooms.sort((a, b) => a.pos - b.pos);
        for (let i = 0; i <= floorRooms.length - count; i++) {
          const selection = floorRooms.slice(i, i + count);
          const span = selection[selection.length - 1].pos - selection[0].pos;
          if (span < minFloorSpan) {
            minFloorSpan = span;
            bestFloorRooms = selection;
          }
        }
      }
    }

    if (bestFloorRooms) return bestFloorRooms;

    // 2. If not on same floor, minimize total travel time between "first and last"
    // We'll interpret "first and last" as the two rooms in the set with max distance
    let bestSet: Room[] | null = null;
    let minMaxDist = Infinity;

    // For each available room as a potential "starting" room
    for (const startRoom of availableRooms) {
      // Find the n-1 closest rooms to this startRoom
      const sortedByDist = [...availableRooms]
        .filter(r => r.id !== startRoom.id)
        .sort((a, b) => calculateTravelTime(startRoom, a) - calculateTravelTime(startRoom, b));
      
      const selection = [startRoom, ...sortedByDist.slice(0, count - 1)];
      
      // Calculate max distance between any two rooms in this selection
      let maxDist = 0;
      for (let i = 0; i < selection.length; i++) {
        for (let j = i + 1; j < selection.length; j++) {
          const d = calculateTravelTime(selection[i], selection[j]);
          if (d > maxDist) maxDist = d;
        }
      }

      if (maxDist < minMaxDist) {
        minMaxDist = maxDist;
        bestSet = selection;
      }
    }

    return bestSet;
  };

  const handleBook = () => {
    if (bookingCount < 1 || bookingCount > 5) {
      setMessage('You can book between 1 and 5 rooms.');
      return;
    }

    const selectedRooms = findBestRooms(bookingCount);
    if (!selectedRooms) {
      setMessage('Not enough rooms available.');
      return;
    }

    const selectedIds = selectedRooms.map(r => r.id);
    setRooms(rooms.map(r => selectedIds.includes(r.id) ? { ...r, isBooked: true } : r));
    setLastBookedIds(selectedIds);
    setMessage(`Successfully booked ${bookingCount} rooms: ${selectedIds.join(', ')}`);
  };

  return (
    <div className="min-h-screen bg-white text-gray-900 p-4 md:p-8 font-sans flex flex-col items-center">
      {/* Controls Row */}
      <div className="flex flex-wrap items-center justify-center gap-3 mb-8 w-full max-w-4xl">
        <div className="flex border-2 border-gray-600 rounded flex-1 min-w-[150px] max-w-[200px]">
          <input 
            type="number" 
            min="1" 
            max="5" 
            placeholder="No of Rooms"
            value={bookingCount || ''}
            onChange={(e) => setBookingCount(parseInt(e.target.value) || 0)}
            className="px-4 py-2 w-full outline-none text-base md:text-lg"
          />
        </div>
        <button 
          onClick={handleBook}
          className="border-2 border-gray-600 px-4 md:px-8 py-2 text-base md:text-lg font-medium hover:bg-gray-100 transition-colors flex-1 min-w-[100px]"
        >
          Book
        </button>
        <button 
          onClick={resetBookings}
          className="border-2 border-gray-600 px-4 md:px-8 py-2 text-base md:text-lg font-medium hover:bg-gray-100 transition-colors flex-1 min-w-[100px]"
        >
          Reset
        </button>
        <button 
          onClick={randomizeOccupancy}
          className="border-2 border-gray-600 px-4 md:px-8 py-2 text-base md:text-lg font-medium hover:bg-gray-100 transition-colors flex-1 min-w-[100px]"
        >
          Random
        </button>
      </div>

      {/* Building Visualization */}
      <div className="w-full max-w-full overflow-x-auto flex flex-col items-center">
        <div className="flex gap-4 md:gap-8 items-stretch min-w-fit px-4 pb-4">
          {/* Lift Area */}
          <div className="w-12 md:w-32 border-2 border-gray-600 flex items-center justify-center text-gray-400 font-bold text-xs md:text-xl uppercase tracking-widest" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
            Lift / Stairs
          </div>

          {/* Rooms Grid */}
          <div className="flex flex-col gap-2 md:gap-3">
            {Array.from({ length: TOTAL_FLOORS }, (_, i) => 10 - i).map(floor => (
              <div key={floor} className="flex gap-2 md:gap-3">
                {rooms.filter(r => r.floor === floor).map(room => (
                  <div 
                    key={room.id}
                    className={`
                      w-7 h-6 md:w-10 md:h-8 border-2 border-gray-600 transition-all duration-300 flex items-center justify-center text-[8px] md:text-[10px] font-bold
                      ${lastBookedIds.includes(room.id) ? 'bg-green-400' : 
                        room.isBooked ? 'bg-gray-300 text-gray-500' : 'bg-white'}
                    `}
                    title={`Room ${room.id}`}
                  >
                    {room.id}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Status Message */}
      {message && (
        <div className={`mt-8 px-6 py-2 rounded-full text-sm font-medium border ${message.includes('Success') ? 'bg-green-50 text-green-700 border-green-200' : 'bg-gray-50 text-gray-700 border-gray-200'}`}>
          {message}
        </div>
      )}
    </div>
  );
};

export default App;
