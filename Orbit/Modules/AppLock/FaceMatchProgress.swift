/// Accumulates consecutive usable frames from a single scan.
struct FaceMatchProgress {
    enum Frame: Equatable {
        case matched
        case rejected
        case unusable
    }

    enum Comparison {
        case closest
        case majority
    }

    static let requiredFrames = 4
    static let minimumEnrollmentSamples = 8
    private(set) var matchingFrames = 0
    private var rejectingFrames = 0
    private var sawMatchingFrame = false
    private var sawConsistentRejection = false

    static func classify(distances: [Float?], threshold: Float, comparison: Comparison) -> Frame {
        guard threshold.isFinite, threshold >= 0 else { return .unusable }
        let usable = distances.compactMap { distance -> Float? in
            guard let distance, distance.isFinite, distance >= 0 else { return nil }
            return distance
        }
        guard !usable.isEmpty else { return .unusable }
        switch comparison {
        case .closest:
            return usable.contains { $0 <= threshold } ? .matched : .rejected
        case .majority:
            guard usable.count >= minimumEnrollmentSamples, usable.count == distances.count else { return .unusable }
            let matchingCount = usable.filter { $0 <= threshold }.count
            return matchingCount > usable.count / 2 ? .matched : .rejected
        }
    }

    mutating func record(_ frame: Frame) {
        switch frame {
        case .matched:
            matchingFrames += 1
            rejectingFrames = 0
            sawMatchingFrame = true
        case .rejected:
            matchingFrames = 0
            rejectingFrames += 1
            sawConsistentRejection = sawConsistentRejection || rejectingFrames >= Self.requiredFrames
        case .unusable:
            matchingFrames = 0
            rejectingFrames = 0
        }
    }

    var hasConsistentMismatch: Bool { sawConsistentRejection && !sawMatchingFrame }
}
